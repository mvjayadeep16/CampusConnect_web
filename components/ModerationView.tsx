"use client";

import React from "react";
import { Flag, UserX } from "lucide-react";
import type { ModerationItem, UserProfile } from "@/types/campus";

interface ModerationViewProps {
  active: boolean;
  moderationQueue: ModerationItem[];
  userProfiles: Record<string, UserProfile>;
  onActOnModItem: (
    itemId: string,
    action: "Approve" | "Remove" | "Warn"
  ) => void;
  onResetUserFlag: (email: string) => void;
  onWarnUser: (email: string) => void;
}

export function ModerationView({
  active,
  moderationQueue,
  userProfiles,
  onActOnModItem,
  onResetUserFlag,
  onWarnUser,
}: ModerationViewProps) {
  const flaggedUsers = Object.values(userProfiles).filter(
    (u) =>
      u.is_flagged || (u.rejected_reports_count && u.rejected_reports_count >= 3)
  );

  return (
    <section
      id="view-moderation"
      className={`app-section ${active ? "active" : ""}`}
    >
      <div className="page-header">
        <h1 className="page-title" style={{ color: "var(--accent-rose)" }}>
          Admin Moderation Queue
        </h1>
        <p className="page-subtitle">
          Unified queue of user-flagged content and accounts flagged due to
          repeated invalid reports (3-rejection rule).
        </p>
      </div>

      <h2
        style={{
          fontSize: "1.3rem",
          fontWeight: 700,
          marginBottom: "12px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <Flag size={20} style={{ color: "var(--accent-rose)" }} /> Flagged
        Content Reports
      </h2>
      <div className="mod-table-container">
        <table className="mod-table">
          <thead>
            <tr>
              <th>Content Type</th>
              <th>Content Summary</th>
              <th>Reported By</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="mod-content-tbody">
            {moderationQueue.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  style={{
                    textAlign: "center",
                    color: "var(--text-muted)",
                    padding: "24px",
                  }}
                >
                  No pending content reports in moderation queue.
                </td>
              </tr>
            ) : (
              moderationQueue.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="badge badge-reported">
                      {item.content_type}
                    </span>
                  </td>
                  <td>
                    <strong>{item.content_summary}</strong>
                  </td>
                  <td>{item.reporter_name}</td>
                  <td>{item.reason}</td>
                  <td>
                    <span className="badge badge-acknowledged">
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onActOnModItem(item.id, "Approve")}
                        style={{ color: "var(--accent-emerald)" }}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-rose btn-sm"
                        onClick={() => onActOnModItem(item.id, "Remove")}
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onActOnModItem(item.id, "Warn")}
                      >
                        Warn User
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h2
        style={{
          fontSize: "1.3rem",
          fontWeight: 700,
          margin: "32px 0 12px 0",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <UserX size={20} style={{ color: "var(--accent-rose)" }} /> Users
        Flagged for Invalid Reports (3-Rejection Rule)
      </h2>
      <div className="mod-table-container">
        <table className="mod-table">
          <thead>
            <tr>
              <th>User Name</th>
              <th>Email</th>
              <th>Course / Year</th>
              <th>Rejected Reports</th>
              <th>Account Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="mod-users-tbody">
            {flaggedUsers.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  style={{
                    textAlign: "center",
                    color: "var(--text-muted)",
                    padding: "24px",
                  }}
                >
                  No user accounts flagged for repeat invalid reports.
                </td>
              </tr>
            ) : (
              flaggedUsers.map((u) => (
                <tr key={u.email}>
                  <td>
                    <strong>{u.name}</strong>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    {u.course} ({u.year})
                  </td>
                  <td>
                    <span
                      style={{
                        color: "var(--accent-rose)",
                        fontWeight: 700,
                      }}
                    >
                      {u.rejected_reports_count || 3} Rejections
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-rejected">
                      Review Required
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onResetUserFlag(u.email)}
                      >
                        Clear Flag
                      </button>
                      <button
                        type="button"
                        className="btn btn-rose btn-sm"
                        onClick={() => onWarnUser(u.email)}
                      >
                        Issue Warning
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
