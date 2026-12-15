"use client";

import React, { useState } from "react";
import { Flag, MapPin, PlusCircle, Search, ThumbsUp, Wrench } from "lucide-react";
import type {
  Issue,
  IssueStatus,
  ModerationContentType,
  UserProfile,
} from "@/types/campus";

interface IssuesViewProps {
  active: boolean;
  currentUser: UserProfile | null;
  issues: Issue[];
  issueUpvotes: Set<string>;
  onOpenNewIssueModal: () => void;
  onToggleUpvote: (issueId: string) => void;
  onAdminStatusChange: (issueId: string, newStatus: IssueStatus) => void;
  onOpenReportAbuse: (
    type: ModerationContentType,
    contentId: string,
    snippet: string
  ) => void;
}

const STATUS_BADGE_MAP: Record<IssueStatus, string> = {
  Reported: "badge-reported",
  Acknowledged: "badge-acknowledged",
  "In Progress": "badge-inprogress",
  Fixed: "badge-fixed",
  "Rejected — Invalid": "badge-rejected",
};

export function IssuesView({
  active,
  currentUser,
  issues,
  issueUpvotes,
  onOpenNewIssueModal,
  onToggleUpvote,
  onAdminStatusChange,
  onOpenReportAbuse,
}: IssuesViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [buildingFilter, setBuildingFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [hiddenImages, setHiddenImages] = useState<Record<string, boolean>>({});

  const normalizedSearch = searchTerm.toLowerCase();
  const filtered = issues.filter((issue) => {
    const matchSearch =
      issue.description.toLowerCase().includes(normalizedSearch) ||
      issue.building.toLowerCase().includes(normalizedSearch) ||
      issue.category.toLowerCase().includes(normalizedSearch);
    const matchBuilding =
      buildingFilter === "All" || issue.building === buildingFilter;
    const matchCategory =
      categoryFilter === "All" || issue.category === categoryFilter;
    return matchSearch && matchBuilding && matchCategory;
  });

  const isAdmin = Boolean(currentUser?.is_admin);

  return (
    <section
      id="view-issues"
      className={`app-section ${active ? "active" : ""}`}
    >
      <div className="header-action-row">
        <div className="page-header" style={{ margin: "20px 0 0 0" }}>
          <h1 className="page-title" style={{ color: "var(--text-main)" }}>
            Campus{" "}
            <span style={{ color: "var(--accent-amber)" }}>Issue Reporter</span>
          </h1>
          <p className="page-subtitle">
            Report physical or technical infrastructure issues on campus. Upvote
            existing issues to highlight priority.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-amber"
          onClick={onOpenNewIssueModal}
        >
          <PlusCircle size={18} /> Report New Issue
        </button>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Search size={18} />
          <input
            type="text"
            id="filter-issue-search"
            className="form-input"
            placeholder="Search issues..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label
            className="form-label"
            htmlFor="filter-issue-building"
            style={{ margin: 0 }}
          >
            Building:
          </label>
          <select
            id="filter-issue-building"
            className="form-select"
            style={{ width: "auto", padding: "8px 12px" }}
            value={buildingFilter}
            onChange={(e) => setBuildingFilter(e.target.value)}
          >
            <option value="All">All Locations</option>
            <option value="Tech Park">Tech Park</option>
            <option value="University Building">University Building</option>
            <option value="Hostel Block A/B/C">Hostel Block A/B/C</option>
            <option value="Academic Block 1/2">Academic Block 1/2</option>
            <option value="Library">Library</option>
          </select>
        </div>

        <div className="filter-group">
          <label
            className="form-label"
            htmlFor="filter-issue-category"
            style={{ margin: 0 }}
          >
            Category:
          </label>
          <select
            id="filter-issue-category"
            className="form-select"
            style={{ width: "auto", padding: "8px 12px" }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Electrical">Electrical</option>
            <option value="Plumbing">Plumbing</option>
            <option value="WiFi">WiFi</option>
            <option value="Cleanliness">Cleanliness</option>
            <option value="Safety">Safety</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      <div id="issues-feed" className="feed-grid">
        {filtered.length === 0 ? (
          <div className="empty-state" style={{ gridColumn: "1 / -1" }}>
            <div className="empty-icon">
              <Wrench size={40} />
            </div>
            <h3>No issues reported yet</h3>
            <p>
              No maintenance issues match your current filters. Click
              &quot;Report New Issue&quot; to add one.
            </p>
          </div>
        ) : (
          filtered.map((issue) => {
            const userUpvoted = issueUpvotes.has(
              `${issue.id}_${currentUser?.id}`
            );
            const badgeClass =
              STATUS_BADGE_MAP[issue.status] || "badge-reported";

            return (
              <div
                key={issue.id}
                className="card issue-card"
                id={`issue-card-${issue.id}`}
              >
                {issue.photo_url && !hiddenImages[issue.id] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={issue.photo_url}
                    alt="Issue Photo"
                    className="issue-photo-thumb"
                    onError={() =>
                      setHiddenImages((prev) => ({ ...prev, [issue.id]: true }))
                    }
                  />
                )}

                <div className="issue-header">
                  <div>
                    <span className={`badge ${badgeClass}`}>{issue.status}</span>
                    <span
                      className="tag-pill-option"
                      style={{
                        fontSize: "0.75rem",
                        marginLeft: "6px",
                        cursor: "default",
                      }}
                    >
                      {issue.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`upvote-btn ${userUpvoted ? "voted" : ""}`}
                    onClick={() => onToggleUpvote(issue.id)}
                  >
                    <ThumbsUp size={14} />
                    <span>{issue.upvotes_count || 0}</span>
                  </button>
                </div>

                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "1.05rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <MapPin
                      size={16}
                      style={{ color: "var(--accent-amber)" }}
                    />
                    {issue.building}
                  </div>
                  <p
                    style={{
                      color: "var(--text-main)",
                      marginTop: "8px",
                      fontSize: "0.95rem",
                    }}
                  >
                    {issue.description}
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "0.8rem",
                    color: "var(--text-muted)",
                    borderTop: "1px solid var(--border-color)",
                    paddingTop: "12px",
                    marginTop: "auto",
                  }}
                >
                  <div>
                    Reported by <strong>{issue.user_name}</strong> (
                    {issue.course || "Student"})
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      alignItems: "center",
                    }}
                  >
                    {isAdmin && (
                      <select
                        value={issue.status}
                        onChange={(e) =>
                          onAdminStatusChange(
                            issue.id,
                            e.target.value as IssueStatus
                          )
                        }
                        className="form-select"
                        style={{
                          padding: "2px 6px",
                          fontSize: "0.8rem",
                          width: "auto",
                        }}
                      >
                        <option value="Reported">Reported</option>
                        <option value="Acknowledged">Acknowledged</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Fixed">Fixed</option>
                        <option value="Rejected — Invalid">
                          Rejected — Invalid
                        </option>
                      </select>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        onOpenReportAbuse(
                          "issue",
                          issue.id,
                          issue.description.slice(0, 30)
                        )
                      }
                    >
                      <Flag size={12} /> Report
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
