"use client";

import React, { useState } from "react";
import { ArrowRight, GraduationCap, UserPlus } from "lucide-react";
import type { UserRole } from "@/types/campus";

interface AuthViewProps {
  active: boolean;
  isSubmitting: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (payload: {
    name: string;
    email: string;
    password: string;
    course: string;
    year: string;
    role: UserRole;
  }) => Promise<void>;
  onForgotPassword: () => Promise<void>;
}

export function AuthView({
  active,
  isSubmitting,
  onLogin,
  onSignup,
  onForgotPassword,
}: AuthViewProps) {
  const [tab, setTab] = useState<"login" | "signup">("login");

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup form state
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupCourse, setSignupCourse] = useState("Computer Science");
  const [signupYear, setSignupYear] = useState("2nd Year");
  const [signupRole, setSignupRole] = useState<UserRole>("Student");

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLogin(loginEmail, loginPassword);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSignup({
      name: signupName,
      email: signupEmail,
      password: signupPassword,
      course: signupCourse,
      year: signupYear,
      role: signupRole,
    });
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
              Welcome to CampusConnect
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              Sign in with your university college email address
            </p>
          </div>

          <div className="auth-tabs">
            <div
              className={`auth-tab ${tab === "login" ? "active" : ""}`}
              id="tab-login"
              onClick={() => setTab("login")}
            >
              Log In
            </div>
            <div
              className={`auth-tab ${tab === "signup" ? "active" : ""}`}
              id="tab-signup"
              onClick={() => setTab("signup")}
            >
              Sign Up
            </div>
          </div>

          {tab === "login" ? (
            <form id="form-login" onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="login-email">
                  College Email
                </label>
                <input
                  type="email"
                  id="login-email"
                  className="form-input"
                  placeholder="student@university.edu"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <label className="form-label" htmlFor="login-password">
                    Password
                  </label>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      onForgotPassword();
                    }}
                    style={{
                      fontSize: "0.8rem",
                      color: "var(--accent-blue)",
                      textDecoration: "none",
                      fontWeight: 500,
                    }}
                  >
                    Forgot Password?
                  </a>
                </div>
                <input
                  type="password"
                  id="login-password"
                  className="form-input"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%", marginTop: "12px" }}
                id="btn-submit-login"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner" /> Processing...
                  </>
                ) : (
                  <>
                    Sign In <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form id="form-signup" onSubmit={handleSignupSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="signup-name">
                  Full Name
                </label>
                <input
                  type="text"
                  id="signup-name"
                  className="form-input"
                  placeholder="Jane Doe"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="signup-email">
                  College Email (Verification Sent)
                </label>
                <input
                  type="email"
                  id="signup-email"
                  className="form-input"
                  placeholder="jane.doe@university.edu"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  required
                />
                <span className="form-hint">
                  Must be your valid university email address.
                </span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="signup-password">
                  Password
                </label>
                <input
                  type="password"
                  id="signup-password"
                  className="form-input"
                  placeholder="At least 6 characters"
                  minLength={6}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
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
                  <label className="form-label" htmlFor="signup-course">
                    Course / Branch
                  </label>
                  <select
                    id="signup-course"
                    className="form-select"
                    value={signupCourse}
                    onChange={(e) => setSignupCourse(e.target.value)}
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
                  <label className="form-label" htmlFor="signup-year">
                    Year of Study
                  </label>
                  <select
                    id="signup-year"
                    className="form-select"
                    value={signupYear}
                    onChange={(e) => setSignupYear(e.target.value)}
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
                <label className="form-label" htmlFor="signup-role">
                  Account Role
                </label>
                <select
                  id="signup-role"
                  className="form-select"
                  value={signupRole}
                  onChange={(e) => setSignupRole(e.target.value as UserRole)}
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
                id="btn-submit-signup"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner" /> Processing...
                  </>
                ) : (
                  <>
                    Create College Account <UserPlus size={18} />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
