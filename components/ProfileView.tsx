"use client";

import React from "react";
import type { UserProfile } from "@/types/campus";
import { getRoleTagClass, getUserInitials } from "./Navbar";

interface ProfileViewProps {
  active: boolean;
  currentUser: UserProfile | null;
}

export function ProfileView({ active, currentUser }: ProfileViewProps) {
  const user = currentUser;

  return (
    <section
      id="view-profile"
      className={`app-section ${active ? "active" : ""}`}
    >
      <div className="page-header">
        <h1 className="page-title">My College Profile</h1>
        <p className="page-subtitle">
          Your student credentials, reported issues, and activity log.
        </p>
      </div>

      <div
        className="card"
        style={{ maxWidth: "600px", marginBottom: "32px" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            marginBottom: "24px",
          }}
        >
          <div
            className="user-avatar"
            id="profile-avatar-large"
            style={{ width: "64px", height: "64px", fontSize: "1.6rem" }}
          >
            {user ? getUserInitials(user.name) : "U"}
          </div>
          <div>
            <h2
              id="profile-name"
              style={{ fontSize: "1.4rem", fontWeight: 700 }}
            >
              {user?.name ?? "Student User"}
            </h2>
            <p
              id="profile-email"
              style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}
            >
              {user?.email ?? "student@university.edu"}
            </p>
            <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
              <span
                className={`role-tag ${user ? getRoleTagClass(user) : "student"}`}
                id="profile-role-badge"
              >
                {user ? (user.is_admin ? "Admin" : user.role) : "Student"}
              </span>
              <span
                className="badge badge-fixed"
                style={{ fontSize: "0.7rem" }}
              >
                Verified College Email
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "16px",
            borderTop: "1px solid var(--border-color)",
            paddingTop: "20px",
          }}
        >
          <div>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-muted)",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              Course &amp; Branch
            </span>
            <div id="profile-course" style={{ fontWeight: 600 }}>
              {user?.course ?? "Computer Science"}
            </div>
          </div>
          <div>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-muted)",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              Year of Study
            </span>
            <div id="profile-year" style={{ fontWeight: 600 }}>
              {user?.year ?? "2nd Year"}
            </div>
          </div>
          <div>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-muted)",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              Rejected Reports Count
            </span>
            <div
              id="profile-rejected-count"
              style={{ fontWeight: 600, color: "var(--accent-rose)" }}
            >
              {`${user?.rejected_reports_count || 0} / 3`}
            </div>
          </div>
          <div>
            <span
              style={{
                fontSize: "0.8rem",
                color: "var(--text-muted)",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              Account Status
            </span>
            <div
              id="profile-status"
              style={{
                fontWeight: 600,
                color: user?.is_flagged
                  ? "var(--accent-rose)"
                  : "var(--accent-emerald)",
              }}
            >
              {user?.is_flagged
                ? "Flagged for Review"
                : "Active (Good Standing)"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
