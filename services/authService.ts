import type { Session, User } from "@supabase/supabase-js";
import type { UserProfile, UserRole } from "@/types/campus";
import {
  createAuthenticatedSupabaseClient,
  getSupabaseClient,
  isSupabaseConfigured,
} from "./supabaseClient";
import {
  getUserProfiles,
  saveCurrentUser,
  saveUserProfiles,
} from "./storageService";

export interface AuthResult {
  ok: boolean;
  user?: UserProfile;
  error?: string;
}

export interface SessionResolution {
  user: UserProfile | null;
  error?: string;
}

export interface OnboardingInput {
  name: string;
  course: string;
  year: string;
  role: Extract<UserRole, "Student" | "Senior/Alumni">;
}

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  course: string;
  year: string;
  role: UserRole;
  is_admin: boolean;
  rejected_reports_count: number;
  is_flagged: boolean;
  profile_completed?: boolean;
}

function formatSupabaseError(err: {
  message: string;
  code?: string;
  hint?: string | null;
}): string {
  const parts = [err.message];
  if (err.code) parts.push(`(code: ${err.code})`);
  if (err.hint) parts.push(`— ${err.hint}`);
  return parts.join(" ");
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    course: row.course,
    year: row.year,
    role: row.role,
    is_admin: Boolean(row.is_admin || row.role === "Admin"),
    rejected_reports_count: row.rejected_reports_count ?? 0,
    is_flagged: Boolean(row.is_flagged),
    profile_completed: Boolean(
      row.profile_completed || row.is_admin || row.role === "Admin"
    ),
  };
}

function cacheUserProfile(profile: UserProfile): void {
  const userProfiles = getUserProfiles();
  userProfiles[profile.email.toLowerCase()] = profile;
  saveUserProfiles(userProfiles);
  saveCurrentUser(profile);
}

function extractGoogleDisplayName(authUser: User): string {
  const meta = authUser.user_metadata ?? {};
  const fromMeta =
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta.name === "string" && meta.name.trim());
  if (fromMeta) return fromMeta;
  if (authUser.email) return authUser.email.split("@")[0];
  return "Student User";
}

export async function signInWithGoogle(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and enable Google in Supabase Auth.",
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: "Unable to initialize Supabase client." };
  }

  const redirectTo =
    typeof window !== "undefined" ? window.location.origin : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function fetchProfileForSession(
  session: Session
): Promise<SessionResolution> {
  const authUser = session.user;
  const authedClient = createAuthenticatedSupabaseClient(session.access_token);
  if (!authedClient) {
    return { user: null, error: "Missing authenticated session token." };
  }

  const { data: existing, error: selectError } = await authedClient
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle();

  if (selectError) {
    return { user: null, error: formatSupabaseError(selectError) };
  }

  if (existing) {
    const profile = mapProfileRow(existing as ProfileRow);
    cacheUserProfile(profile);
    return { user: profile };
  }

  // Fallback insert if the auth trigger has not yet created the profile row
  const email = (authUser.email ?? "").toLowerCase();
  const displayName = extractGoogleDisplayName(authUser);

  const { data: inserted, error: insertError } = await authedClient
    .from("profiles")
    .insert({
      id: authUser.id,
      full_name: displayName,
      email,
      course: "Computer Science",
      year: "2nd Year",
      role: "Student",
      is_admin: false,
      rejected_reports_count: 0,
      is_flagged: false,
      profile_completed: false,
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    return {
      user: null,
      error: insertError
        ? formatSupabaseError(insertError)
        : "Failed to initialize your profile.",
    };
  }

  const profile = mapProfileRow(inserted as ProfileRow);
  cacheUserProfile(profile);
  return { user: profile };
}

export async function resolveSupabaseSessionProfile(): Promise<SessionResolution> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    saveCurrentUser(null);
    return { user: null };
  }

  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    const hashParams = new URLSearchParams(
      window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash
    );
    const oauthError =
      url.searchParams.get("error_description") ||
      url.searchParams.get("error") ||
      hashParams.get("error_description") ||
      hashParams.get("error");

    if (oauthError) {
      window.history.replaceState({}, "", url.pathname);
      return { user: null, error: decodeURIComponent(oauthError) };
    }
  }

  // getSession() waits for detectSessionInUrl to parse any OAuth hash/code first
  const { data, error } = await supabase.auth.getSession();

  if (typeof window !== "undefined") {
    const url = new URL(window.location.href);
    if (
      url.searchParams.has("code") ||
      window.location.hash.includes("access_token")
    ) {
      window.history.replaceState({}, "", url.pathname);
    }
  }

  if (error) {
    return { user: null, error: error.message };
  }

  if (!data.session?.user) {
    saveCurrentUser(null);
    return { user: null };
  }

  return fetchProfileForSession(data.session);
}

export async function completeGoogleOnboarding(
  userId: string,
  input: OnboardingInput
): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase client is not configured.",
    };
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (sessionError || !accessToken) {
    return {
      ok: false,
      error:
        sessionError?.message ||
        "Your Google session expired. Please sign in again.",
    };
  }

  const authedClient = createAuthenticatedSupabaseClient(accessToken);
  if (!authedClient) {
    return { ok: false, error: "Supabase client is not configured." };
  }

  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { ok: false, error: "Please enter your full name." };
  }

  const safeRole: Extract<UserRole, "Student" | "Senior/Alumni"> =
    input.role === "Senior/Alumni" ? "Senior/Alumni" : "Student";

  const { data, error } = await authedClient
    .from("profiles")
    .update({
      full_name: trimmedName,
      course: input.course,
      year: input.year,
      role: safeRole,
      profile_completed: true,
    })
    .eq("id", userId)
    .select("*")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error
        ? formatSupabaseError(error)
        : "Could not complete profile setup.",
    };
  }

  const updated = mapProfileRow(data as ProfileRow);
  cacheUserProfile(updated);
  return { ok: true, user: updated };
}

export async function logoutUser(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  saveCurrentUser(null);
}
