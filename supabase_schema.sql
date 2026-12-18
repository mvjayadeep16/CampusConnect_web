-- CampusConnect Complete Supabase Schema (Hardened RLS Edition)
-- Run this in your Supabase Project's SQL Editor to set up all tables,
-- non-recursive security helper functions, strict Row Level Security policies,
-- integrity triggers, and initial demonstration events.

-- ============================================================================
-- 1. PROFILES TABLE (Created first so helper functions can reference it)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    course TEXT NOT NULL,
    year TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Student', 'Senior/Alumni', 'Admin')),
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    rejected_reports_count INT NOT NULL DEFAULT 0 CHECK (rejected_reports_count >= 0),
    is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    profile_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS profile_completed BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 1B. SECURITY HELPER FUNCTIONS (SECURITY DEFINER to avoid RLS recursion)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND (is_admin = TRUE OR role = 'Admin')
    );
$$;

CREATE OR REPLACE FUNCTION public.is_senior_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND (is_admin = TRUE OR role IN ('Senior/Alumni', 'Admin'))
    );
$$;

CREATE OR REPLACE FUNCTION public.is_flagged_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(
        (SELECT is_flagged FROM public.profiles WHERE id = auth.uid()),
        FALSE
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_senior_or_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_flagged_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_senior_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_flagged_user() TO authenticated;

DROP POLICY IF EXISTS "Allow public read access on profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users or admins to update profiles" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own_non_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;

-- Only authenticated campus users can read profiles (prevents anonymous email scraping)
CREATE POLICY "profiles_select_authenticated"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (auth.uid() IS NOT NULL);

-- Users can only insert their own non-admin, unflagged profile
CREATE POLICY "profiles_insert_own_non_admin"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = id
        AND role IN ('Student', 'Senior/Alumni')
        AND is_admin = FALSE
        AND rejected_reports_count = 0
        AND is_flagged = FALSE
    );

-- Users can update their own profile; admins can update any profile
-- (Sensitive columns are additionally locked by guard_profile_sensitive_columns trigger)
CREATE POLICY "profiles_update_own_or_admin"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id OR public.is_admin())
    WITH CHECK (
        public.is_admin()
        OR (
            auth.uid() = id
            AND is_admin = FALSE
            AND role IN ('Student', 'Senior/Alumni')
        )
    );

CREATE POLICY "profiles_delete_admin"
    ON public.profiles FOR DELETE
    TO authenticated
    USING (public.is_admin());

-- Prevent non-admins from escalating role/is_admin or resetting moderation counters
-- (Allows setting Student / Senior/Alumni once during initial Google OAuth profile completion)
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    is_initial_onboarding BOOLEAN;
BEGIN
    IF NOT public.is_admin() THEN
        is_initial_onboarding := (OLD.profile_completed = FALSE AND NEW.profile_completed = TRUE);

        IF NEW.is_admin IS DISTINCT FROM OLD.is_admin
           OR NEW.rejected_reports_count IS DISTINCT FROM OLD.rejected_reports_count
           OR NEW.is_flagged IS DISTINCT FROM OLD.is_flagged
           OR NEW.email IS DISTINCT FROM OLD.email THEN
            RAISE EXCEPTION 'Only administrators may modify admin status, email, or moderation flags.';
        END IF;

        IF NEW.role = 'Admin' THEN
            RAISE EXCEPTION 'Users cannot self-assign the Admin role.';
        END IF;

        IF NOT is_initial_onboarding AND (
            NEW.role IS DISTINCT FROM OLD.role
            OR NEW.profile_completed IS DISTINCT FROM OLD.profile_completed
        ) THEN
            RAISE EXCEPTION 'Only administrators may modify role after onboarding.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_sensitive_columns
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.guard_profile_sensitive_columns();

-- ============================================================================
-- 2. ISSUES TABLE & UPVOTES (Module 1)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    course TEXT NOT NULL,
    building TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    photo_url TEXT,
    status TEXT NOT NULL DEFAULT 'Reported' CHECK (status IN ('Reported', 'Acknowledged', 'In Progress', 'Fixed', 'Rejected — Invalid')),
    upvotes_count INT NOT NULL DEFAULT 0 CHECK (upvotes_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on issues" ON public.issues;
DROP POLICY IF EXISTS "Allow auth users to insert issues" ON public.issues;
DROP POLICY IF EXISTS "Allow admin to update issues" ON public.issues;
DROP POLICY IF EXISTS "issues_select_authenticated" ON public.issues;
DROP POLICY IF EXISTS "issues_insert_own_unflagged" ON public.issues;
DROP POLICY IF EXISTS "issues_update_admin_or_own_reported" ON public.issues;
DROP POLICY IF EXISTS "issues_delete_admin" ON public.issues;

CREATE POLICY "issues_select_authenticated"
    ON public.issues FOR SELECT
    USING (auth.role() = 'authenticated');

-- Enforces owner identity, initial 'Reported' status, 0 initial upvotes, and unflagged account
CREATE POLICY "issues_insert_own_unflagged"
    ON public.issues FOR INSERT
    WITH CHECK (
        auth.role() = 'authenticated'
        AND auth.uid() = user_id
        AND status = 'Reported'
        AND upvotes_count = 0
        AND NOT public.is_flagged_user()
    );

-- Admins can update any issue (status transitions); authors can only edit while still 'Reported'
CREATE POLICY "issues_update_admin_or_own_reported"
    ON public.issues FOR UPDATE
    USING (
        public.is_admin()
        OR (auth.uid() = user_id AND status = 'Reported')
    )
    WITH CHECK (
        public.is_admin()
        OR (auth.uid() = user_id AND status = 'Reported')
    );

CREATE POLICY "issues_delete_admin"
    ON public.issues FOR DELETE
    USING (public.is_admin());

-- Prevent non-admins from forging upvotes_count or status on issues
CREATE OR REPLACE FUNCTION public.guard_issue_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_admin() AND current_setting('campusconnect.internal_upvote_sync', TRUE) IS DISTINCT FROM 'on' THEN
        IF NEW.status IS DISTINCT FROM OLD.status
           OR NEW.upvotes_count IS DISTINCT FROM OLD.upvotes_count
           OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
            RAISE EXCEPTION 'Only administrators may alter issue status or upvote counts.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_issue_sensitive_columns ON public.issues;
CREATE TRIGGER trg_guard_issue_sensitive_columns
    BEFORE UPDATE ON public.issues
    FOR EACH ROW EXECUTE FUNCTION public.guard_issue_sensitive_columns();

-- 3-Rejection Rule trigger: increments author's rejected_reports_count & flags at >= 3
CREATE OR REPLACE FUNCTION public.handle_issue_rejection_flag()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.status = 'Rejected — Invalid'
       AND OLD.status IS DISTINCT FROM 'Rejected — Invalid'
       AND NEW.user_id IS NOT NULL THEN
        UPDATE public.profiles
        SET
            rejected_reports_count = rejected_reports_count + 1,
            is_flagged = CASE
                WHEN rejected_reports_count + 1 >= 3 THEN TRUE
                ELSE is_flagged
            END
        WHERE id = NEW.user_id;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_handle_issue_rejection_flag ON public.issues;
CREATE TRIGGER trg_handle_issue_rejection_flag
    AFTER UPDATE OF status ON public.issues
    FOR EACH ROW EXECUTE FUNCTION public.handle_issue_rejection_flag();

-- Table for Upvotes (1 per user per issue)
CREATE TABLE IF NOT EXISTS public.issue_upvotes (
    issue_id UUID REFERENCES public.issues(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (issue_id, user_id)
);

ALTER TABLE public.issue_upvotes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on issue_upvotes" ON public.issue_upvotes;
DROP POLICY IF EXISTS "Allow auth user to upvote" ON public.issue_upvotes;
DROP POLICY IF EXISTS "Allow auth user to remove upvote" ON public.issue_upvotes;
DROP POLICY IF EXISTS "issue_upvotes_select_authenticated" ON public.issue_upvotes;
DROP POLICY IF EXISTS "issue_upvotes_insert_own" ON public.issue_upvotes;
DROP POLICY IF EXISTS "issue_upvotes_delete_own" ON public.issue_upvotes;

CREATE POLICY "issue_upvotes_select_authenticated"
    ON public.issue_upvotes FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "issue_upvotes_insert_own"
    ON public.issue_upvotes FOR INSERT
    WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

CREATE POLICY "issue_upvotes_delete_own"
    ON public.issue_upvotes FOR DELETE
    USING (auth.role() = 'authenticated' AND auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.sync_issue_upvotes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    PERFORM set_config('campusconnect.internal_upvote_sync', 'on', TRUE);
    IF TG_OP = 'INSERT' THEN
        UPDATE public.issues SET upvotes_count = upvotes_count + 1 WHERE id = NEW.issue_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.issues SET upvotes_count = GREATEST(0, upvotes_count - 1) WHERE id = OLD.issue_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_issue_upvotes_count ON public.issue_upvotes;
CREATE TRIGGER trg_sync_issue_upvotes_count
    AFTER INSERT OR DELETE ON public.issue_upvotes
    FOR EACH ROW EXECUTE FUNCTION public.sync_issue_upvotes_count();

-- ============================================================================
-- 3. EDUCATIONAL POSTS, REPLIES & EDIT SUGGESTIONS (Module 2)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.edu_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    user_role TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('Experience', 'Request')),
    company_name TEXT,
    role_position TEXT,
    topics TEXT[] NOT NULL DEFAULT '{}',
    categories TEXT[] NOT NULL DEFAULT '{}' CHECK (COALESCE(array_length(categories, 1), 0) >= 1),
    description TEXT NOT NULL,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_outdated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.edu_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on edu_posts" ON public.edu_posts;
DROP POLICY IF EXISTS "Allow auth users to insert edu_posts" ON public.edu_posts;
DROP POLICY IF EXISTS "Allow user or admin update on edu_posts" ON public.edu_posts;
DROP POLICY IF EXISTS "edu_posts_select_authenticated" ON public.edu_posts;
DROP POLICY IF EXISTS "edu_posts_insert_role_enforced" ON public.edu_posts;
DROP POLICY IF EXISTS "edu_posts_update_own_or_admin" ON public.edu_posts;
DROP POLICY IF EXISTS "edu_posts_delete_own_or_admin" ON public.edu_posts;

CREATE POLICY "edu_posts_select_authenticated"
    ON public.edu_posts FOR SELECT
    USING (auth.role() = 'authenticated');

-- Enforces mandatory category tag, unverified initial state, and Senior/Alumni-only Experience posts
CREATE POLICY "edu_posts_insert_role_enforced"
    ON public.edu_posts FOR INSERT
    WITH CHECK (
        auth.role() = 'authenticated'
        AND auth.uid() = user_id
        AND is_verified = FALSE
        AND is_outdated = FALSE
        AND COALESCE(array_length(categories, 1), 0) >= 1
        AND NOT public.is_flagged_user()
        AND (type = 'Request' OR (type = 'Experience' AND public.is_senior_or_admin()))
    );

CREATE POLICY "edu_posts_update_own_or_admin"
    ON public.edu_posts FOR UPDATE
    USING (auth.uid() = user_id OR public.is_admin())
    WITH CHECK (
        public.is_admin()
        OR (auth.uid() = user_id AND is_verified = FALSE)
    );

CREATE POLICY "edu_posts_delete_own_or_admin"
    ON public.edu_posts FOR DELETE
    USING (auth.uid() = user_id OR public.is_admin());

-- Threaded Replies
CREATE TABLE IF NOT EXISTS public.edu_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.edu_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    user_role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.edu_replies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on edu_replies" ON public.edu_replies;
DROP POLICY IF EXISTS "Allow auth user to reply" ON public.edu_replies;
DROP POLICY IF EXISTS "edu_replies_select_authenticated" ON public.edu_replies;
DROP POLICY IF EXISTS "edu_replies_insert_own" ON public.edu_replies;
DROP POLICY IF EXISTS "edu_replies_delete_own_or_admin" ON public.edu_replies;

CREATE POLICY "edu_replies_select_authenticated"
    ON public.edu_replies FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "edu_replies_insert_own"
    ON public.edu_replies FOR INSERT
    WITH CHECK (
        auth.role() = 'authenticated'
        AND auth.uid() = user_id
        AND NOT public.is_flagged_user()
    );

CREATE POLICY "edu_replies_delete_own_or_admin"
    ON public.edu_replies FOR DELETE
    USING (auth.uid() = user_id OR public.is_admin());

-- Edit Suggestions / Outdated flags
CREATE TABLE IF NOT EXISTS public.edu_edit_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.edu_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    suggestion_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.edu_edit_suggestions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on edit suggestions" ON public.edu_edit_suggestions;
DROP POLICY IF EXISTS "Allow insert edit suggestions" ON public.edu_edit_suggestions;
DROP POLICY IF EXISTS "edu_edit_suggestions_select_own_or_admin" ON public.edu_edit_suggestions;
DROP POLICY IF EXISTS "edu_edit_suggestions_insert_own" ON public.edu_edit_suggestions;
DROP POLICY IF EXISTS "edu_edit_suggestions_delete_admin" ON public.edu_edit_suggestions;

CREATE POLICY "edu_edit_suggestions_select_own_or_admin"
    ON public.edu_edit_suggestions FOR SELECT
    USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "edu_edit_suggestions_insert_own"
    ON public.edu_edit_suggestions FOR INSERT
    WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

CREATE POLICY "edu_edit_suggestions_delete_admin"
    ON public.edu_edit_suggestions FOR DELETE
    USING (public.is_admin());

-- ============================================================================
-- 4. EVENTS, INTERESTS & TEAMMATE REQUESTS (Module 3)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('Hackathon', 'Workshop')),
    domains TEXT[] NOT NULL DEFAULT '{}',
    event_date TEXT NOT NULL,
    team_size TEXT,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on events" ON public.events;
DROP POLICY IF EXISTS "Allow admin to insert events" ON public.events;
DROP POLICY IF EXISTS "events_select_authenticated" ON public.events;
DROP POLICY IF EXISTS "events_insert_admin_only" ON public.events;
DROP POLICY IF EXISTS "events_update_admin_only" ON public.events;
DROP POLICY IF EXISTS "events_delete_admin_only" ON public.events;

CREATE POLICY "events_select_authenticated"
    ON public.events FOR SELECT
    USING (auth.role() = 'authenticated');

-- Strictly admins can create, update, or delete events
CREATE POLICY "events_insert_admin_only"
    ON public.events FOR INSERT
    WITH CHECK (public.is_admin() AND auth.uid() = created_by);

CREATE POLICY "events_update_admin_only"
    ON public.events FOR UPDATE
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "events_delete_admin_only"
    ON public.events FOR DELETE
    USING (public.is_admin());

-- Event Interested count junction table
CREATE TABLE IF NOT EXISTS public.event_interests (
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (event_id, user_id)
);

ALTER TABLE public.event_interests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on event_interests" ON public.event_interests;
DROP POLICY IF EXISTS "Allow toggle interested" ON public.event_interests;
DROP POLICY IF EXISTS "Allow delete interested" ON public.event_interests;
DROP POLICY IF EXISTS "event_interests_select_authenticated" ON public.event_interests;
DROP POLICY IF EXISTS "event_interests_insert_own" ON public.event_interests;
DROP POLICY IF EXISTS "event_interests_delete_own" ON public.event_interests;

CREATE POLICY "event_interests_select_authenticated"
    ON public.event_interests FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "event_interests_insert_own"
    ON public.event_interests FOR INSERT
    WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

CREATE POLICY "event_interests_delete_own"
    ON public.event_interests FOR DELETE
    USING (auth.role() = 'authenticated' AND auth.uid() = user_id);

-- Teammate Requests Table
CREATE TABLE IF NOT EXISTS public.teammate_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    role_needed TEXT NOT NULL,
    message TEXT NOT NULL,
    contact_info TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.teammate_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on teammate_requests" ON public.teammate_requests;
DROP POLICY IF EXISTS "Allow user to post teammate request" ON public.teammate_requests;
DROP POLICY IF EXISTS "teammate_requests_select_authenticated" ON public.teammate_requests;
DROP POLICY IF EXISTS "teammate_requests_insert_own" ON public.teammate_requests;
DROP POLICY IF EXISTS "teammate_requests_update_own_or_admin" ON public.teammate_requests;
DROP POLICY IF EXISTS "teammate_requests_delete_own_or_admin" ON public.teammate_requests;

CREATE POLICY "teammate_requests_select_authenticated"
    ON public.teammate_requests FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "teammate_requests_insert_own"
    ON public.teammate_requests FOR INSERT
    WITH CHECK (
        auth.role() = 'authenticated'
        AND auth.uid() = user_id
        AND NOT public.is_flagged_user()
    );

CREATE POLICY "teammate_requests_update_own_or_admin"
    ON public.teammate_requests FOR UPDATE
    USING (auth.uid() = user_id OR public.is_admin())
    WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "teammate_requests_delete_own_or_admin"
    ON public.teammate_requests FOR DELETE
    USING (auth.uid() = user_id OR public.is_admin());

-- ============================================================================
-- 5. MODERATION QUEUE TABLE (Admin Dashboard)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.moderation_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type TEXT NOT NULL CHECK (content_type IN ('issue', 'edu_post', 'edu_reply')),
    content_id UUID NOT NULL,
    content_summary TEXT NOT NULL,
    reported_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reporter_name TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Removed', 'Warned')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.moderation_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on moderation queue for admins" ON public.moderation_queue;
DROP POLICY IF EXISTS "Allow auth user to report content" ON public.moderation_queue;
DROP POLICY IF EXISTS "Allow admin to update moderation queue" ON public.moderation_queue;
DROP POLICY IF EXISTS "moderation_queue_select_admin_or_reporter" ON public.moderation_queue;
DROP POLICY IF EXISTS "moderation_queue_insert_own_pending" ON public.moderation_queue;
DROP POLICY IF EXISTS "moderation_queue_update_admin_only" ON public.moderation_queue;
DROP POLICY IF EXISTS "moderation_queue_delete_admin_only" ON public.moderation_queue;

-- Only admins or the original reporter can view queue items
CREATE POLICY "moderation_queue_select_admin_or_reporter"
    ON public.moderation_queue FOR SELECT
    USING (public.is_admin() OR auth.uid() = reported_by);

-- Authenticated users can submit reports only as themselves with status 'Pending'
CREATE POLICY "moderation_queue_insert_own_pending"
    ON public.moderation_queue FOR INSERT
    WITH CHECK (
        auth.role() = 'authenticated'
        AND auth.uid() = reported_by
        AND status = 'Pending'
    );

CREATE POLICY "moderation_queue_update_admin_only"
    ON public.moderation_queue FOR UPDATE
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

CREATE POLICY "moderation_queue_delete_admin_only"
    ON public.moderation_queue FOR DELETE
    USING (public.is_admin());

-- ============================================================================
-- 6. AUTH SIGNUP TRIGGER (Hardened against client role escalation)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    requested_role TEXT;
    safe_role TEXT;
    resolved_name TEXT;
BEGIN
    requested_role := COALESCE(new.raw_user_meta_data->>'role', 'Student');
    safe_role := CASE
        WHEN requested_role IN ('Student', 'Senior/Alumni') THEN requested_role
        ELSE 'Student'
    END;

    resolved_name := COALESCE(
        NULLIF(new.raw_user_meta_data->>'full_name', ''),
        NULLIF(new.raw_user_meta_data->>'name', ''),
        NULLIF(split_part(new.email, '@', 1), ''),
        'Student User'
    );

    INSERT INTO public.profiles (id, full_name, email, course, year, role, is_admin, profile_completed)
    VALUES (
        new.id,
        resolved_name,
        new.email,
        COALESCE(new.raw_user_meta_data->>'course', 'Computer Science'),
        COALESCE(new.raw_user_meta_data->>'year', '2nd Year'),
        safe_role,
        FALSE,
        FALSE
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name),
        email = EXCLUDED.email;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 7. INITIAL DEMONSTRATION SEED DATA
-- ============================================================================
INSERT INTO public.events (id, title, type, domains, event_date, team_size, description)
VALUES
(
    'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    'Campus HackNation 2026',
    'Hackathon',
    ARRAY['Web Dev', 'AI/ML', 'Mobile'],
    '2026-08-25',
    '2-4 members',
    'Build innovative AI & Web solutions for campus challenges in a 24-hour sprint with prizes worth $5,000!'
),
(
    'b2c3d4e5-f6a7-8901-bcde-f23456789012',
    'System Design & Distributed Systems Workshop',
    'Workshop',
    ARRAY['System Design', 'Backend', 'Cloud'],
    '2026-08-18',
    'Solo / Open',
    'Hands-on session on building scalable microservices, load balancers, and caching systems with alumni tech leads.'
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 8. SCHEMA & TABLE PRIVILEGES (Required for authenticated REST access; RLS enforces row rules)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.issues FROM anon;
REVOKE ALL ON public.issue_upvotes FROM anon;
REVOKE ALL ON public.edu_posts FROM anon;
REVOKE ALL ON public.edu_replies FROM anon;
REVOKE ALL ON public.edu_edit_suggestions FROM anon;
REVOKE ALL ON public.events FROM anon;
REVOKE ALL ON public.event_interests FROM anon;
REVOKE ALL ON public.teammate_requests FROM anon;
REVOKE ALL ON public.moderation_queue FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.issues TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.issue_upvotes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.edu_posts TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.edu_replies TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.edu_edit_suggestions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.event_interests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teammate_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.moderation_queue TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
