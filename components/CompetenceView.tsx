"use client";

import React, { useState } from "react";
import {
  Calendar,
  CalendarPlus,
  Rocket,
  Search,
  Star,
  UserPlus,
  Users,
} from "lucide-react";
import type { CampusEvent, TeammateRequest, UserProfile } from "@/types/campus";

interface CompetenceViewProps {
  active: boolean;
  currentUser: UserProfile | null;
  events: CampusEvent[];
  eventInterests: Set<string>;
  teammateRequests: TeammateRequest[];
  onOpenNewEventModal: () => void;
  onToggleInterest: (eventId: string) => void;
  onOpenTeammateModal: (eventId: string) => void;
}

export function CompetenceView({
  active,
  currentUser,
  events,
  eventInterests,
  teammateRequests,
  onOpenNewEventModal,
  onToggleInterest,
  onOpenTeammateModal,
}: CompetenceViewProps) {
  const [typeFilter, setTypeFilter] = useState("All");
  const [searchVal, setSearchVal] = useState("");

  const normalizedSearch = searchVal.toLowerCase();
  const filtered = events.filter((evt) => {
    const matchType = typeFilter === "All" || evt.type === typeFilter;
    const matchSearch =
      !normalizedSearch ||
      evt.title.toLowerCase().includes(normalizedSearch) ||
      (evt.domains || []).some((d) =>
        d.toLowerCase().includes(normalizedSearch)
      );
    return matchType && matchSearch;
  });

  const interestArray = Array.from(eventInterests);

  return (
    <section
      id="view-competence"
      className={`app-section ${active ? "active" : ""}`}
    >
      <div className="header-action-row">
        <div className="page-header" style={{ margin: "20px 0 0 0" }}>
          <h1 className="page-title">
            Competence Hub —{" "}
            <span style={{ color: "var(--accent-violet)" }}>
              Hackathons &amp; Workshops
            </span>
          </h1>
          <p className="page-subtitle">
            Participate in campus hackathons, technical workshops, and find
            complementary skill teammates.
          </p>
        </div>

        {currentUser?.is_admin && (
          <button
            type="button"
            className="btn btn-violet"
            id="btn-create-event"
            onClick={onOpenNewEventModal}
          >
            <CalendarPlus size={18} /> Post Event
          </button>
        )}
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label
            className="form-label"
            htmlFor="filter-event-type"
            style={{ margin: 0 }}
          >
            Event Type:
          </label>
          <select
            id="filter-event-type"
            className="form-select"
            style={{ width: "auto", padding: "8px 12px" }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Types</option>
            <option value="Hackathon">Hackathons</option>
            <option value="Workshop">Workshops</option>
          </select>
        </div>

        <div className="search-input-wrap">
          <Search size={18} />
          <input
            type="text"
            id="filter-event-search"
            className="form-input"
            placeholder="Search events by title or domain tags..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
        </div>
      </div>

      <div id="competence-feed" className="feed-grid">
        {filtered.length === 0 ? (
          <div className="empty-state" style={{ gridColumn: "1 / -1" }}>
            <div className="empty-icon">
              <Rocket size={40} />
            </div>
            <h3>No events found</h3>
            <p>No hackathons or workshops match your filter criteria.</p>
          </div>
        ) : (
          filtered.map((evt) => {
            const userInterested = eventInterests.has(
              `${evt.id}_${currentUser?.id}`
            );
            const interestCount = interestArray.filter((k) =>
              k.startsWith(evt.id)
            ).length;
            const teammates = teammateRequests.filter(
              (tm) => tm.event_id === evt.id
            );

            return (
              <div
                key={evt.id}
                className="card event-card"
                id={`event-card-${evt.id}`}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "12px",
                  }}
                >
                  <div>
                    <span
                      className={`event-type-badge ${evt.type.toLowerCase()}`}
                    >
                      {evt.type}
                    </span>
                    <h3
                      style={{
                        fontSize: "1.25rem",
                        fontWeight: 700,
                        marginTop: "6px",
                      }}
                    >
                      {evt.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    className={`btn ${userInterested ? "btn-violet" : "btn-outline"} btn-sm`}
                    onClick={() => onToggleInterest(evt.id)}
                  >
                    <Star size={14} />
                    Interested ({interestCount})
                  </button>
                </div>

                <p style={{ color: "var(--text-main)", fontSize: "0.95rem" }}>
                  {evt.description}
                </p>

                <div
                  style={{
                    display: "flex",
                    gap: "16px",
                    fontSize: "0.85rem",
                    color: "var(--text-muted)",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Calendar size={14} /> Date:{" "}
                    <strong>{evt.event_date}</strong>
                  </div>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Users size={14} /> Requirement:{" "}
                    <strong>{evt.team_size}</strong>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {(evt.domains || []).map((d) => (
                    <span
                      key={d}
                      className="tag-pill-option"
                      style={{
                        fontSize: "0.75rem",
                        padding: "2px 10px",
                        cursor: "default",
                      }}
                    >
                      {d}
                    </span>
                  ))}
                </div>

                {evt.type === "Hackathon" && (
                  <div
                    style={{
                      borderTop: "1px solid var(--border-color)",
                      paddingTop: "12px",
                      marginTop: "4px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: "0.9rem",
                          color: "var(--accent-violet)",
                        }}
                      >
                        Looking for Teammates ({teammates.length}):
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onOpenTeammateModal(evt.id)}
                      >
                        <UserPlus size={12} /> Post Teammate Card
                      </button>
                    </div>

                    <div className="teammate-list">
                      {teammates.length === 0 ? (
                        <div
                          style={{
                            fontSize: "0.85rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          No teammate requests yet. Click above to post your
                          card!
                        </div>
                      ) : (
                        teammates.map((tm) => (
                          <div key={tm.id} className="teammate-card">
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                fontWeight: 600,
                                fontSize: "0.85rem",
                              }}
                            >
                              <span>{tm.user_name}</span>
                              <span
                                className="role-tag student"
                                style={{
                                  background: "var(--accent-violet-light)",
                                  color: "var(--accent-violet-text)",
                                }}
                              >
                                {tm.role_needed}
                              </span>
                            </div>
                            <p
                              style={{
                                fontSize: "0.85rem",
                                margin: "4px 0",
                              }}
                            >
                              &quot;{tm.message}&quot;
                            </p>
                            <div
                              style={{
                                fontSize: "0.75rem",
                                color: "var(--text-muted)",
                              }}
                            >
                              Contact: <strong>{tm.contact_info}</strong>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
