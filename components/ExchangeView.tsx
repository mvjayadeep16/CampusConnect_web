"use client";

import React, { useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  CheckCircle,
  Edit3,
  Flag,
  HelpCircle,
  Search,
} from "lucide-react";
import type {
  EduPost,
  EduPostType,
  EduReply,
  ModerationContentType,
  UserProfile,
} from "@/types/campus";

interface ExchangeViewProps {
  active: boolean;
  currentUser: UserProfile | null;
  eduPosts: EduPost[];
  eduReplies: EduReply[];
  onOpenNewEduModal: (defaultType: EduPostType) => void;
  onPostReply: (postId: string, content: string) => boolean;
  onToggleVerified: (postId: string) => void;
  onOpenSuggestEdit: (postId: string) => void;
  onOpenReportAbuse: (
    type: ModerationContentType,
    contentId: string,
    snippet: string
  ) => void;
}

const TOPIC_PILLS = [
  "All",
  "DSA",
  "DAA",
  "OOPs",
  "DBMS",
  "OS",
  "Networks",
  "HR",
  "Aptitude",
  "System Design",
] as const;

export function ExchangeView({
  active,
  currentUser,
  eduPosts,
  eduReplies,
  onOpenNewEduModal,
  onPostReply,
  onToggleVerified,
  onOpenSuggestEdit,
  onOpenReportAbuse,
}: ExchangeViewProps) {
  const [searchComp, setSearchComp] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedTopic, setSelectedTopic] = useState("All");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const canPostExp = Boolean(
    currentUser?.role.includes("Senior") || currentUser?.is_admin
  );

  const normalizedComp = searchComp.toLowerCase();
  const filtered = eduPosts.filter((post) => {
    const matchComp =
      !normalizedComp ||
      (post.company_name || "").toLowerCase().includes(normalizedComp);
    const matchType = typeFilter === "All" || post.type === typeFilter;
    const matchTopic =
      selectedTopic === "All" || (post.topics || []).includes(selectedTopic);
    return matchComp && matchType && matchTopic;
  });

  const handleReplySubmit = (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const content = (replyDrafts[postId] || "").trim();
    if (!content) return;
    const ok = onPostReply(postId, content);
    if (ok) {
      setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
    }
  };

  return (
    <section
      id="view-exchange"
      className={`app-section ${active ? "active" : ""}`}
    >
      <div className="header-action-row">
        <div className="page-header" style={{ margin: "20px 0 0 0" }}>
          <h1 className="page-title">
            Educational{" "}
            <span style={{ color: "var(--accent-blue)" }}>
              Resource Exchange
            </span>
          </h1>
          <p className="page-subtitle">
            Learn from placement interview experiences shared by seniors or ask
            academic &amp; tech preparation questions.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {canPostExp && (
            <button
              type="button"
              className="btn btn-blue"
              id="btn-share-exp"
              onClick={() => onOpenNewEduModal("Experience")}
            >
              <Award size={18} /> Share Experience (Senior)
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onOpenNewEduModal("Request")}
          >
            <HelpCircle size={18} /> Ask Question
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Search size={18} />
          <input
            type="text"
            id="filter-edu-search"
            className="form-input"
            placeholder="Search by company name (e.g., Google, Amazon, Microsoft)..."
            value={searchComp}
            onChange={(e) => setSearchComp(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label
            className="form-label"
            htmlFor="filter-edu-type"
            style={{ margin: 0 }}
          >
            Type:
          </label>
          <select
            id="filter-edu-type"
            className="form-select"
            style={{ width: "auto", padding: "8px 12px" }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Posts</option>
            <option value="Experience">Experiences (Senior Only)</option>
            <option value="Request">Requests &amp; Questions</option>
          </select>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
        id="edu-topic-pills"
      >
        {TOPIC_PILLS.map((topic) => (
          <span
            key={topic}
            className={`tag-pill-option ${selectedTopic === topic ? "selected" : ""}`}
            onClick={() => setSelectedTopic(topic)}
          >
            {topic === "All" ? "All Topics" : topic}
          </span>
        ))}
      </div>

      <div
        id="exchange-feed"
        style={{ display: "flex", flexDirection: "column", gap: "20px" }}
      >
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <BookOpen size={40} />
            </div>
            <h3>No exchange posts found</h3>
            <p>
              No experience posts or student questions match your filters.
            </p>
          </div>
        ) : (
          filtered.map((post) => {
            const isExp = post.type === "Experience";
            const replies = eduReplies.filter((r) => r.post_id === post.id);

            return (
              <div
                key={post.id}
                className={`card edu-card ${isExp ? "" : "request"}`}
                id={`edu-card-${post.id}`}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <span
                      className={`post-type-tag ${isExp ? "experience" : "request"}`}
                    >
                      {post.type}
                    </span>
                    {post.company_name && (
                      <h3 style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                        {post.company_name}
                      </h3>
                    )}
                    {post.role_position && (
                      <span
                        style={{
                          color: "var(--text-muted)",
                          fontSize: "0.9rem",
                        }}
                      >
                        ({post.role_position})
                      </span>
                    )}
                    {post.is_verified && (
                      <span className="verified-badge">
                        <CheckCircle size={14} /> Verified
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    Last updated:{" "}
                    {new Date(
                      post.updated_at || post.created_at
                    ).toLocaleDateString()}
                  </div>
                </div>

                <p style={{ fontSize: "0.98rem", color: "var(--text-main)" }}>
                  {post.description}
                </p>

                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {(post.topics || []).map((t) => (
                    <span
                      key={t}
                      className="tag-pill-option"
                      style={{
                        fontSize: "0.75rem",
                        padding: "2px 10px",
                        cursor: "default",
                      }}
                    >
                      {t}
                    </span>
                  ))}
                  {(post.categories || []).map((c) => (
                    <span
                      key={c}
                      className="tag-pill-option"
                      style={{
                        fontSize: "0.75rem",
                        padding: "2px 10px",
                        background: "var(--bg-subtle)",
                        cursor: "default",
                      }}
                    >
                      #{c}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderTop: "1px solid var(--border-color)",
                    paddingTop: "12px",
                    fontSize: "0.85rem",
                    color: "var(--text-muted)",
                  }}
                >
                  <div>
                    Posted by <strong>{post.user_name}</strong> (
                    {post.user_role})
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    {currentUser?.is_admin && !post.is_verified && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onToggleVerified(post.id)}
                        style={{ color: "var(--accent-emerald)" }}
                      >
                        <Check size={12} /> Verify
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onOpenSuggestEdit(post.id)}
                    >
                      <Edit3 size={12} /> Suggest Edit
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        onOpenReportAbuse(
                          "edu_post",
                          post.id,
                          (post.company_name || post.description).slice(0, 30)
                        )
                      }
                    >
                      <Flag size={12} /> Report
                    </button>
                  </div>
                </div>

                <div className="replies-container">
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    Replies ({replies.length}):
                  </div>

                  {replies.map((r) => (
                    <div key={r.id} className="reply-card">
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: "0.85rem",
                          marginBottom: "4px",
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <span>{r.user_name}</span>
                        <span
                          style={{
                            fontWeight: "normal",
                            color: "var(--text-muted)",
                            fontSize: "0.75rem",
                          }}
                        >
                          {new Date(r.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div>{r.content}</div>
                    </div>
                  ))}

                  <form
                    onSubmit={(e) => handleReplySubmit(e, post.id)}
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginTop: "6px",
                    }}
                  >
                    <input
                      type="text"
                      className="form-input"
                      style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                      placeholder="Write a reply or answer..."
                      value={replyDrafts[post.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      required
                    />
                    <button type="submit" className="btn btn-blue btn-sm">
                      Reply
                    </button>
                  </form>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
