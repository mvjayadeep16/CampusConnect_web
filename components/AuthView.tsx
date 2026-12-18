"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, GraduationCap } from "lucide-react";
import type { UserProfile, UserRole } from "@/types/campus";

interface AuthViewProps {
  active: boolean;
  isSubmitting: boolean;
  authError: string | null;
  onboardingUser: UserProfile | null;
  onGoogleSignIn: () => Promise<void>;
  onCompleteOnboarding: (payload: {
    name: string;
    course: string;
    year: string;
    role: Extract<UserRole, "Student" | "Senior/Alumni">;
  }) => Promise<void>;
  onSwitchAccount: () => Promise<void>;
}

function GoogleLogoIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthView({
  active,
  isSubmitting,
  authError,
  onboardingUser,
  onGoogleSignIn,
  onCompleteOnboarding,
  onSwitchAccount,
}: AuthViewProps) {
  const [name, setName] = useState("");
  const [course, setCourse] = useState("Computer Science");
  const [year, setYear] = useState("2nd Year");
  const [role, setRole] =
    useState<Extract<UserRole, "Student" | "Senior/Alumni">>("Student");

  useEffect(() => {
    if (onboardingUser) {
      setName(onboardingUser.name || "");
      setCourse(onboardingUser.course || "Computer Science");
      setYear(onboardingUser.year || "2nd Year");
      setRole(
        onboardingUser.role === "Senior/Alumni" ? "Senior/Alumni" : "Student"
      );
    }
  }, [onboardingUser]);

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCompleteOnboarding({ name, course, year, role });
  };

  return (
    <section
      id="view-auth"
      className={`app-section ${active ? "active" : ""}`}
    >
      <div className="auth-container">
        <div className="auth-card">
          <div style={{ textAlign: "center", marginBottom: "24px" }}>
            <div
              style={{
                display: "inline-flex",
                width: "56px",
                height: "56px",
                background: "var(--bg-subtle)",
                borderRadius: "50%",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "12px",
              }}
            >
              <GraduationCap size={28} />
            </div>
            <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>
              {onboardingUser
                ? "Complete Your College Profile"
                : "Welcome to CampusConnect"}
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              {onboardingUser
                ? `Signed in with Google as ${onboardingUser.email}`
                : "Sign in securely with your Google account"}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              style={{
                background: "var(--accent-rose-light)",
                color: "var(--accent-rose-text)",
                padding: "12px 14px",
                borderRadius: "var(--radius-md)",
                fontSize: "0.85rem",
                marginBottom: "16px",
                border: "1px solid rgba(225, 29, 72, 0.2)",
              }}
            >
              {authError}
            </div>
          )}

          {!onboardingUser ? (
            <div>
              <button
                type="button"
                id="btn-google-signin"
                className="btn btn-outline"
                onClick={onGoogleSignIn}
                disabled={isSubmitting}
                style={{
                  width: "100%",
                  padding: "12px 20px",
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-color)",
                  fontWeight: 600,
                }}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner" /> Redirecting to Google...
                  </>
                ) : (
                  <>
                    <GoogleLogoIcon />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <p
                className="form-hint"
                style={{ textAlign: "center", marginTop: "14px" }}
              >
                Verified Google Sign-In (@gmail.com and workspace accounts).
              </p>
            </div>
          ) : (
            <form id="form-onboarding" onSubmit={handleOnboardingSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="onboarding-name">
                  Full Name
                </label>
                <input
                  type="text"
                  id="onboarding-name"
                  className="form-input"
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "12px",
                }}
              >
                <div className="form-group">
                  <label className="form-label" htmlFor="onboarding-course">
                    Course / Branch
                  </label>
                  <select
                    id="onboarding-course"
                    className="form-select"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    required
                  >
                    <option value="Computer Science">Computer Science</option>
                    <option value="Information Tech">Information Tech</option>
                    <option value="Electronics & Comm">
                      Electronics & Comm
                    </option>
                    <option value="Electrical Eng">Electrical Eng</option>
                    <option value="Mechanical Eng">Mechanical Eng</option>
                    <option value="Civil Eng">Civil Eng</option>
                    <option value="Business & Management">
                      Business & Mgmt
                    </option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="onboarding-year">
                    Year of Study
                  </label>
                  <select
                    id="onboarding-year"
                    className="form-select"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    required
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Alumni / Grad">Alumni / Grad</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="onboarding-role">
                  Account Role
                </label>
                <select
                  id="onboarding-role"
                  className="form-select"
                  value={role}
                  onChange={(e) =>
                    setRole(
                      e.target.value as Extract<
                        UserRole,
                        "Student" | "Senior/Alumni"
                      >
                    )
                  }
                  required
                >
                  <option value="Student">Student</option>
                  <option value="Senior/Alumni">
                    Senior / Alumni (Can post Experience)
                  </option>
                </select>
                <span className="form-hint">
                  Senior/Alumni role unlocks posting interview experiences.
                </span>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%", marginTop: "12px" }}
                id="btn-submit-onboarding"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner" /> Saving Profile...
                  </>
                ) : (
                  <>
                    Continue to CampusConnect <ArrowRight size={18} />
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={onSwitchAccount}
                disabled={isSubmitting}
                style={{ width: "100%", marginTop: "10px" }}
              >
                Use a different Google account
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
