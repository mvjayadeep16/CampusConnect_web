"use client";

import React from "react";
import { ArrowRight, BookOpen, Rocket, Wrench } from "lucide-react";
import type { AppSection, UserProfile } from "@/types/campus";

interface DashboardViewProps {
  active: boolean;
  currentUser: UserProfile | null;
  issuesCount: number;
  postsCount: number;
  eventsCount: number;
  onNavigate: (section: AppSection) => void;
}

export function DashboardView({
  active,
  currentUser,
  issuesCount,
  postsCount,
  eventsCount,
  onNavigate,
}: DashboardViewProps) {
  return (
    <section
      id="view-dashboard"
      className={`app-section ${active ? "active" : ""}`}
    >
      <div className="page-header">
        <h1 className="page-title">
          Welcome back,{" "}
          <span id="dash-user-name" style={{ color: "var(--accent-blue)" }}>
            {currentUser?.name ?? "Student"}
          </span>
        </h1>
        <p className="page-subtitle">
          Your central hub for campus facilities, senior placement guidance, and
          hackathon teams.
        </p>
      </div>

      <div className="dashboard-grid">
        <div
          className="module-card issues"
          onClick={() => onNavigate("issues")}
        >
          <div className="module-icon-wrap">
            <Wrench size={24} />
          </div>
          <h2 className="module-title">Issue Reporter</h2>
          <p className="module-desc">
            Report campus maintenance, electrical, WiFi, or infrastructure
            problems directly to administration and track live status updates.
          </p>
          <div className="module-link">
            Explore Issues <ArrowRight size={16} />
          </div>
        </div>

        <div
          className="module-card exchange"
          onClick={() => onNavigate("exchange")}
        >
          <div className="module-icon-wrap">
            <BookOpen size={24} />
          </div>
          <h2 className="module-title">Educational Exchange</h2>
          <p className="module-desc">
            Read placement &amp; internship experience stories from alumni or ask
            seniors technical course &amp; interview questions.
          </p>
          <div className="module-link">
            Browse Resources <ArrowRight size={16} />
          </div>
        </div>

        <div
          className="module-card competence"
          onClick={() => onNavigate("competence")}
        >
          <div className="module-icon-wrap">
            <Rocket size={24} />
          </div>
          <h2 className="module-title">Competence Hub</h2>
          <p className="module-desc">
            Discover upcoming hackathons &amp; workshops, express interest, and
            find developer or designer teammates for competitions.
          </p>
          <div className="module-link">
            View Events <ArrowRight size={16} />
          </div>
        </div>
      </div>

      <div
        className="card"
        style={{
          marginTop: "24px",
          background:
            "linear-gradient(135deg, #FFFFFF 0%, var(--bg-subtle) 100%)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "20px",
          }}
        >
          <div>
            <h3
              style={{
                fontSize: "1.15rem",
                fontWeight: 700,
                marginBottom: "4px",
              }}
            >
              Campus Activity Overview
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              Join thousands of students building a better connected university
              campus environment.
            </p>
          </div>
          <div style={{ display: "flex", gap: "24px" }}>
            <div>
              <div
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: "var(--accent-amber)",
                }}
                id="stat-issues-count"
              >
                {issuesCount}
              </div>
              <div
                style={{
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                  fontWeight: 600,
                }}
              >
                Active Issues
              </div>
            </div>
            <div>
              <div
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: "var(--accent-blue)",
                }}
                id="stat-posts-count"
              >
                {postsCount}
              </div>
              <div
                style={{
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                  fontWeight: 600,
                }}
              >
                Edu Resources
              </div>
            </div>
            <div>
              <div
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: "var(--accent-violet)",
                }}
                id="stat-events-count"
              >
                {eventsCount}
              </div>
              <div
                style={{
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                  fontWeight: 600,
                }}
              >
                Events Listed
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
