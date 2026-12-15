import type { UserProfile, UserRole } from "@/types/campus";
import { getSupabaseClient } from "./supabaseClient";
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

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  course: string;
  year: string;
  role: UserRole;
}

export async function loginWithCredentials(
  rawEmail: string,
  rawPassword: string
): Promise<AuthResult> {
  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword.trim();

  if (!email || !password) {
    return { ok: false, error: "Please enter both email and password." };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error && !error.message.includes("Invalid login credentials")) {
        console.warn("Supabase auth response:", error.message);
      }
    } catch (err) {
      console.warn("Supabase login exception:", err);
    }
  }

  const userProfiles = getUserProfiles();
  const registeredUser = userProfiles[email];

  if (!registeredUser) {
    return {
      ok: false,
      error: `No registered account found for "${email}". Please Sign Up first.`,
    };
  }

  if (registeredUser.password && registeredUser.password !== password) {
    return {
      ok: false,
      error:
        "Incorrect password for this college email address. Access denied.",
    };
  }

  saveCurrentUser(registeredUser);
  return { ok: true, user: registeredUser };
}

export async function signupUser(input: SignupInput): Promise<AuthResult> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password.trim();

  if (!name || !email || !password) {
    return { ok: false, error: "Please fill out all required fields." };
  }

  if (!email.includes("@")) {
    return {
      ok: false,
      error: "Please provide a valid university email address.",
    };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            course: input.course,
            year: input.year,
            role: input.role,
          },
        },
      });
      if (error) console.warn("Supabase signup info:", error.message);
    } catch (err) {
      console.warn("Supabase signup exception:", err);
    }
  }

  const isAdmin = email.includes("admin");
  const userProfile: UserProfile = {
    id: "usr-" + Date.now(),
    name,
    email,
    password,
    course: input.course,
    year: input.year,
    role: isAdmin ? "Admin" : input.role,
    is_admin: isAdmin,
    rejected_reports_count: 0,
    is_flagged: false,
  };

  const userProfiles = getUserProfiles();
  userProfiles[email] = userProfile;
  saveUserProfiles(userProfiles);
  saveCurrentUser(userProfile);

  return { ok: true, user: userProfile };
}

export async function requestPasswordReset(email: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.resetPasswordForEmail(email);
  }
}

export async function logoutUser(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  saveCurrentUser(null);
}
