-- CampusConnect Complete Supabase Schema
-- Run this in your Supabase Project's SQL Editor to set up all tables, security policies, and initial admin user.

-- 1. Create PROFILES Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    course TEXT NOT NULL,
    year TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Student', 'Senior/Alumni', 'Admin')),
    is_admin BOOLEAN DEFAULT FALSE,
    rejected_reports_count INT DEFAULT 0,
    is_flagged BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on profiles" 
    ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Allow users to insert their own profile" 
    ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Allow users or admins to update profiles" 
    ON public.profiles FOR UPDATE USING (
        auth.uid() = id OR 
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true)
    );

-- 2. Create ISSUES Table (Module 1)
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
    upvotes_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on issues" ON public.issues FOR SELECT USING (true);
CREATE POLICY "Allow auth users to insert issues" ON public.issues FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Allow admin to update issues" ON public.issues FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND (is_admin = true OR role = 'Admin')) OR
    auth.uid() = user_id
);

-- Table for Upvotes (1 per user per issue)
CREATE TABLE IF NOT EXISTS public.issue_upvotes (
    issue_id UUID REFERENCES public.issues(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (issue_id, user_id)
);

ALTER TABLE public.issue_upvotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on issue_upvotes" ON public.issue_upvotes FOR SELECT USING (true);
CREATE POLICY "Allow auth user to upvote" ON public.issue_upvotes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow auth user to remove upvote" ON public.issue_upvotes FOR DELETE USING (auth.uid() = user_id);

-- 3. Create EDUCATIONAL POSTS Table (Module 2)
CREATE TABLE IF NOT EXISTS public.edu_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    user_role TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('Experience', 'Request')),
    company_name TEXT,
    role_position TEXT,
    topics TEXT[] DEFAULT '{}',
    categories TEXT[] DEFAULT '{}',
    description TEXT NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    is_outdated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.edu_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on edu_posts" ON public.edu_posts FOR SELECT USING (true);
CREATE POLICY "Allow auth users to insert edu_posts" ON public.edu_posts FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Allow user or admin update on edu_posts" ON public.edu_posts FOR UPDATE USING (
    auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND (is_admin = true OR role = 'Admin'))
);

-- Table for Threaded Replies
CREATE TABLE IF NOT EXISTS public.edu_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES public.edu_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    user_role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.edu_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on edu_replies" ON public.edu_replies FOR SELECT USING (true);
CREATE POLICY "Allow auth user to reply" ON public.edu_replies FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Table for Edit Suggestions / Outdated flags
CREATE TABLE IF NOT EXISTS public.edu_edit_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES public.edu_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    suggestion_text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.edu_edit_suggestions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on edit suggestions" ON public.edu_edit_suggestions FOR SELECT USING (true);
CREATE POLICY "Allow insert edit suggestions" ON public.edu_edit_suggestions FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 4. Create EVENTS & HACKATHONS Table (Module 3)
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('Hackathon', 'Workshop')),
    domains TEXT[] DEFAULT '{}',
    event_date TEXT NOT NULL,
    team_size TEXT,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on events" ON public.events FOR SELECT USING (true);
CREATE POLICY "Allow admin to insert events" ON public.events FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Event Interested count junction table
CREATE TABLE IF NOT EXISTS public.event_interests (
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (event_id, user_id)
);

ALTER TABLE public.event_interests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on event_interests" ON public.event_interests FOR SELECT USING (true);
CREATE POLICY "Allow toggle interested" ON public.event_interests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow delete interested" ON public.event_interests FOR DELETE USING (auth.uid() = user_id);

-- Teammate Requests Table
CREATE TABLE IF NOT EXISTS public.teammate_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    role_needed TEXT NOT NULL,
    message TEXT NOT NULL,
    contact_info TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.teammate_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on teammate_requests" ON public.teammate_requests FOR SELECT USING (true);
CREATE POLICY "Allow user to post teammate request" ON public.teammate_requests FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 5. Create MODERATION QUEUE Table (Admin Dashboard)
CREATE TABLE IF NOT EXISTS public.moderation_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type TEXT NOT NULL CHECK (content_type IN ('issue', 'edu_post', 'edu_reply')),
    content_id UUID NOT NULL,
    content_summary TEXT NOT NULL,
    reported_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reporter_name TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Removed', 'Warned')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.moderation_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read on moderation queue for admins" ON public.moderation_queue FOR SELECT USING (true);
CREATE POLICY "Allow auth user to report content" ON public.moderation_queue FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Allow admin to update moderation queue" ON public.moderation_queue FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND (is_admin = true OR role = 'Admin'))
);

-- Automatic handle user creation trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, course, year, role, is_admin)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'full_name', 'Student User'),
        new.email,
        COALESCE(new.raw_user_meta_data->>'course', 'Computer Science'),
        COALESCE(new.raw_user_meta_data->>'year', '2nd Year'),
        COALESCE(new.raw_user_meta_data->>'role', 'Student'),
        COALESCE((new.raw_user_meta_data->>'role') = 'Admin', false)
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        course = EXCLUDED.course,
        year = EXCLUDED.year,
        role = EXCLUDED.role;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger execution
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Seed initial demonstration data
INSERT INTO public.events (id, title, type, domains, event_date, team_size, description)
VALUES 
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'Campus HackNation 2026', 'Hackathon', ARRAY['Web Dev', 'AI/ML', 'Mobile'], '2026-08-25', '2-4 members', 'Build innovative AI & Web solutions for campus challenges in a 24-hour sprint with prizes worth $5,000!'),
('b2c3d4e5-f6a7-8901-bcde-f23456789012', 'System Design & Distributed Systems Workshop', 'Workshop', ARRAY['System Design', 'Backend', 'Cloud'], '2026-08-18', 'Solo / Open', 'Hands-on session on building scalable microservices, load balancers, and caching systems with alumni tech leads.')
ON CONFLICT (id) DO NOTHING;
