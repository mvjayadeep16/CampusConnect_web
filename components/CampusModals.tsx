"use client";

import React, { useEffect, useState } from "react";
import { CopyCheck } from "lucide-react";
import type {
  EduPostType,
  EventType,
  Issue,
  ModerationContentType,
  PendingIssuePayload,
  UserProfile,
} from "@/types/campus";
import { Modal } from "./Modal";

export type ActiveModalState =
  | { kind: "none" }
  | { kind: "newIssue" }
  | {
      kind: "duplicateIssue";
      duplicate: Issue;
      pendingData: PendingIssuePayload;
    }
  | { kind: "newEduPost"; defaultType: EduPostType }
  | { kind: "suggestEdit"; postId: string }
  | { kind: "newEvent" }
  | { kind: "teammateRequest"; eventId: string }
  | {
      kind: "reportAbuse";
      contentType: ModerationContentType;
      contentId: string;
      snippet: string;
    }
  | { kind: "notifications" };

interface CampusModalsProps {
  modalState: ActiveModalState;
  currentUser: UserProfile | null;
  onClose: () => void;
  onSubmitNewIssue: (payload: PendingIssuePayload) => void;
  onUpvoteAndCloseDuplicate: (issueId: string) => void;
  onForceSubmitDuplicate: (pendingData: PendingIssuePayload) => void;
  onSubmitEduPost: (payload: {
    type: EduPostType;
    company_name: string;
    role_position: string;
    topics: string[];
    categories: string[];
    description: string;
  }) => boolean;
  onSubmitSuggestEdit: (postId: string, text: string) => void;
  onSubmitNewEvent: (payload: {
    title: string;
    type: EventType;
    domains: string[];
    event_date: string;
    team_size: string;
    description: string;
  }) => void;
  onSubmitTeammate: (payload: {
    event_id: string;
    role_needed: string;
    message: string;
    contact_info: string;
  }) => void;
  onSubmitReportAbuse: (payload: {
    content_type: ModerationContentType;
    content_id: string;
    content_summary: string;
    reason: string;
  }) => void;
}

const DEFAULT_PHOTO_URL =
  "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=60";

const EDU_TOPICS = [
  "DSA",
  "DAA",
  "OOPs",
  "DBMS",
  "OS",
  "Networks",
  "HR",
  "Aptitude",
  "System Design",
];

const EDU_CATEGORIES = ["Company", "Aptitude", "Coding", "HR", "Technical"];

export function CampusModals({
  modalState,
  currentUser,
  onClose,
  onSubmitNewIssue,
  onUpvoteAndCloseDuplicate,
  onForceSubmitDuplicate,
  onSubmitEduPost,
  onSubmitSuggestEdit,
  onSubmitNewEvent,
  onSubmitTeammate,
  onSubmitReportAbuse,
}: CampusModalsProps) {
  // Issue form state
  const [issueCourse, setIssueCourse] = useState("Computer Science");
  const [issueBuilding, setIssueBuilding] = useState("Tech Park");
  const [issueCategory, setIssueCategory] = useState("Electrical");
  const [issuePhotoUrl, setIssuePhotoUrl] = useState<string | null>(null);
  const [issueDesc, setIssueDesc] = useState("");

  // Edu post form state
  const [eduType, setEduType] = useState<EduPostType>("Request");
  const [eduCompany, setEduCompany] = useState("");
  const [eduRolePos, setEduRolePos] = useState("");
  const [eduTopics, setEduTopics] = useState<Set<string>>(new Set());
  const [eduCategories, setEduCategories] = useState<Set<string>>(new Set());
  const [eduDesc, setEduDesc] = useState("");

  // Suggest edit state
  const [suggestText, setSuggestText] = useState("");

  // Event form state
  const [evtTitle, setEvtTitle] = useState("");
  const [evtType, setEvtType] = useState<EventType>("Hackathon");
  const [evtDomains, setEvtDomains] = useState("");
  const [evtDate, setEvtDate] = useState("");
  const [evtTeamSize, setEvtTeamSize] = useState("");
  const [evtDesc, setEvtDesc] = useState("");

  // Teammate form state
  const [tmRole, setTmRole] = useState("Frontend Dev");
  const [tmMsg, setTmMsg] = useState("");
  const [tmContact, setTmContact] = useState("");

  // Report abuse state
  const [reportReason, setReportReason] = useState(
    "Offensive / Inappropriate Language"
  );

  // Reset modal form fields whenever a modal opens
  useEffect(() => {
    if (modalState.kind === "newIssue") {
      setIssueCourse(currentUser?.course || "Computer Science");
      setIssueBuilding("Tech Park");
      setIssueCategory("Electrical");
      setIssuePhotoUrl(null);
      setIssueDesc("");
    } else if (modalState.kind === "newEduPost") {
      setEduType(modalState.defaultType);
      setEduCompany("");
      setEduRolePos("");
      setEduTopics(new Set());
      setEduCategories(new Set());
      setEduDesc("");
    } else if (modalState.kind === "suggestEdit") {
      setSuggestText("");
    } else if (modalState.kind === "newEvent") {
      setEvtTitle("");
      setEvtType("Hackathon");
      setEvtDomains("");
      setEvtDate("");
      setEvtTeamSize("");
      setEvtDesc("");
    } else if (modalState.kind === "teammateRequest") {
      setTmRole("Frontend Dev");
      setTmMsg("");
      setTmContact(currentUser?.email || "");
    } else if (modalState.kind === "reportAbuse") {
      setReportReason("Offensive / Inappropriate Language");
    }
  }, [modalState, currentUser]);

  const isSeniorOrAdmin = Boolean(
    currentUser?.role.includes("Senior") || currentUser?.is_admin
  );

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === "string") {
        setIssuePhotoUrl(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleTopic = (topic: string) => {
    setEduTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topic)) next.delete(topic);
      else next.add(topic);
      return next;
    });
  };

  const toggleCategory = (cat: string) => {
    setEduCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  let title = "Modal Title";
  if (modalState.kind === "newIssue") {
    title = "Report Campus Infrastructure Issue";
  } else if (modalState.kind === "duplicateIssue") {
    title = "Possible Duplicate Detected";
  } else if (modalState.kind === "newEduPost") {
    title = `Publish ${modalState.defaultType} Post`;
  } else if (modalState.kind === "suggestEdit") {
    title = "Suggest Post Edit / Flag Outdated";
  } else if (modalState.kind === "newEvent") {
    title = "Post New Hackathon / Workshop";
  } else if (modalState.kind === "teammateRequest") {
    title = "Post Teammate Request";
  } else if (modalState.kind === "reportAbuse") {
    title = `Report ${modalState.contentType} to Admin`;
  } else if (modalState.kind === "notifications") {
    title = "Notifications & Alerts";
  }

  const courseOptions = Array.from(
    new Set([
      currentUser?.course || "Computer Science",
      "Information Tech",
      "Electronics & Comm",
      "Mechanical Eng",
    ])
  );

  return (
    <Modal open={modalState.kind !== "none"} title={title} onClose={onClose}>
      {modalState.kind === "newIssue" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitNewIssue({
              course: issueCourse,
              building: issueBuilding,
              category: issueCategory,
              photo_url: issuePhotoUrl || DEFAULT_PHOTO_URL,
              description: issueDesc.trim(),
            });
          }}
        >
          <div className="form-group">
            <label className="form-label">Course / Branch</label>
            <select
              id="issue-form-course"
              className="form-select"
              value={issueCourse}
              onChange={(e) => setIssueCourse(e.target.value)}
              required
            >
              {courseOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Building Name Location</label>
            <select
              id="issue-form-building"
              className="form-select"
              value={issueBuilding}
              onChange={(e) => setIssueBuilding(e.target.value)}
              required
            >
              <option value="Tech Park">Tech Park</option>
              <option value="University Building">University Building</option>
              <option value="Hostel Block A/B/C">Hostel Block A/B/C</option>
              <option value="Academic Block 1/2">Academic Block 1/2</option>
              <option value="Library">Library</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Issue Category</label>
            <select
              id="issue-form-category"
              className="form-select"
              value={issueCategory}
              onChange={(e) => setIssueCategory(e.target.value)}
              required
            >
              <option value="Electrical">Electrical</option>
              <option value="Plumbing">Plumbing</option>
              <option value="WiFi">WiFi</option>
              <option value="Cleanliness">Cleanliness</option>
              <option value="Safety">Safety</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Upload Photo from Device</label>
            <input
              type="file"
              id="issue-form-file"
              accept="image/*"
              className="form-input"
              onChange={handleImageSelect}
            />
            <span className="form-hint">
              Browse and select a photo from your computer or phone.
            </span>
            {issuePhotoUrl && (
              <div id="image-preview-container" style={{ marginTop: "10px" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  id="image-preview"
                  src={issuePhotoUrl}
                  alt="Selected Photo Preview"
                  style={{
                    maxHeight: "180px",
                    width: "100%",
                    objectFit: "cover",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-color)",
                  }}
                />
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Description of Issue</label>
            <textarea
              id="issue-form-desc"
              className="form-textarea"
              placeholder="Provide clear details on what needs repair or attention..."
              value={issueDesc}
              onChange={(e) => setIssueDesc(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-amber"
            style={{ width: "100%", marginTop: "12px" }}
          >
            Submit Issue Report
          </button>
        </form>
      )}

      {modalState.kind === "duplicateIssue" && (
        <div style={{ textAlign: "center", padding: "12px 0" }}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <CopyCheck
              size={44}
              style={{ color: "var(--accent-amber)", marginBottom: "12px" }}
            />
          </div>
          <h4 style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            Similar Issue Already Reported!
          </h4>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.9rem",
              marginBottom: "16px",
            }}
          >
            We found a matching issue reported at{" "}
            <strong>{modalState.duplicate.building}</strong> in category{" "}
            <strong>{modalState.duplicate.category}</strong>:
          </p>

          <div
            className="card"
            style={{
              textAlign: "left",
              background: "var(--bg-subtle)",
              marginBottom: "20px",
            }}
          >
            <p style={{ fontSize: "0.95rem", fontWeight: 500 }}>
              &quot;{modalState.duplicate.description}&quot;
            </p>
            <div
              style={{
                fontSize: "0.8rem",
                color: "var(--text-muted)",
                marginTop: "8px",
              }}
            >
              Upvotes: {modalState.duplicate.upvotes_count || 0} • Status:{" "}
              {modalState.duplicate.status}
            </div>
          </div>

          <div
            style={{ display: "flex", gap: "12px", justifyContent: "center" }}
          >
            <button
              type="button"
              className="btn btn-amber"
              onClick={() => onUpvoteAndCloseDuplicate(modalState.duplicate.id)}
            >
              Upvote Existing Issue Instead
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => onForceSubmitDuplicate(modalState.pendingData)}
            >
              Submit Duplicate Anyway
            </button>
          </div>
        </div>
      )}

      {modalState.kind === "newEduPost" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitEduPost({
              type: eduType,
              company_name: eduCompany.trim(),
              role_position: eduRolePos.trim(),
              topics: Array.from(eduTopics),
              categories: Array.from(eduCategories),
              description: eduDesc.trim(),
            });
          }}
        >
          <div className="form-group">
            <label className="form-label">Post Type</label>
            <select
              id="edu-form-type"
              className="form-select"
              value={eduType}
              onChange={(e) => setEduType(e.target.value as EduPostType)}
            >
              <option value="Request">Request / Question</option>
              {isSeniorOrAdmin && (
                <option value="Experience">Experience (Senior / Alumni)</option>
              )}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Company Name (Optional)</label>
            <input
              type="text"
              id="edu-form-company"
              className="form-input"
              placeholder="e.g. Google, Amazon, Microsoft, Infosys"
              value={eduCompany}
              onChange={(e) => setEduCompany(e.target.value)}
            />
          </div>

          {eduType === "Experience" && (
            <div className="form-group" id="group-role-pos">
              <label className="form-label">Role / Position</label>
              <input
                type="text"
                id="edu-form-role"
                className="form-input"
                placeholder="e.g. SDE Intern, Backend Engineer"
                value={eduRolePos}
                onChange={(e) => setEduRolePos(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">
              Topics Covered (Select Relevant)
            </label>
            <div className="tag-select-group">
              {EDU_TOPICS.map((t) => (
                <span
                  key={t}
                  className={`tag-pill-option ${eduTopics.has(t) ? "selected" : ""}`}
                  onClick={() => toggleTopic(t)}
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              Category Enforcement (MUST select at least ONE)
            </label>
            <div className="tag-select-group">
              {EDU_CATEGORIES.map((c) => (
                <span
                  key={c}
                  className={`tag-pill-option ${eduCategories.has(c) ? "selected" : ""}`}
                  onClick={() => toggleCategory(c)}
                >
                  #{c}
                </span>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description / Question Text</label>
            <textarea
              id="edu-form-desc"
              className="form-textarea"
              placeholder="Share detailed interview questions, preparation guidance, or your query..."
              value={eduDesc}
              onChange={(e) => setEduDesc(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-blue"
            style={{ width: "100%", marginTop: "12px" }}
          >
            Publish Exchange Post
          </button>
        </form>
      )}

      {modalState.kind === "suggestEdit" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitSuggestEdit(modalState.postId, suggestText.trim());
          }}
        >
          <div className="form-group">
            <label className="form-label">
              Suggest Edit / Report Outdated Information
            </label>
            <textarea
              id="suggest-edit-text"
              className="form-textarea"
              placeholder="Explain what information is outdated or needs correction..."
              value={suggestText}
              onChange={(e) => setSuggestText(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-blue"
            style={{ width: "100%" }}
          >
            Submit Suggestion for Admin Review
          </button>
        </form>
      )}

      {modalState.kind === "newEvent" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const domains = evtDomains
              .split(",")
              .map((d) => d.trim())
              .filter(Boolean);
            onSubmitNewEvent({
              title: evtTitle.trim(),
              type: evtType,
              domains,
              event_date: evtDate,
              team_size: evtTeamSize.trim(),
              description: evtDesc.trim(),
            });
          }}
        >
          <div className="form-group">
            <label className="form-label">Event Title</label>
            <input
              type="text"
              id="evt-form-title"
              className="form-input"
              placeholder="e.g. Campus AI Hackathon 2026"
              value={evtTitle}
              onChange={(e) => setEvtTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Event Type</label>
            <select
              id="evt-form-type"
              className="form-select"
              value={evtType}
              onChange={(e) => setEvtType(e.target.value as EventType)}
              required
            >
              <option value="Hackathon">Hackathon</option>
              <option value="Workshop">Workshop</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              Domain / Topic Tags (Comma separated)
            </label>
            <input
              type="text"
              id="evt-form-domains"
              className="form-input"
              placeholder="Web Dev, AI/ML, Cloud, System Design"
              value={evtDomains}
              onChange={(e) => setEvtDomains(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Event Date</label>
            <input
              type="date"
              id="evt-form-date"
              className="form-input"
              value={evtDate}
              onChange={(e) => setEvtDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Team Size Requirement</label>
            <input
              type="text"
              id="evt-form-teamsize"
              className="form-input"
              placeholder="e.g. 2-4 members, Solo / Open"
              value={evtTeamSize}
              onChange={(e) => setEvtTeamSize(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Event Description</label>
            <textarea
              id="evt-form-desc"
              className="form-textarea"
              placeholder="Detailed description of hackathon track, rules, prizes, or workshop topics..."
              value={evtDesc}
              onChange={(e) => setEvtDesc(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-violet"
            style={{ width: "100%", marginTop: "12px" }}
          >
            Publish Campus Event
          </button>
        </form>
      )}

      {modalState.kind === "teammateRequest" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitTeammate({
              event_id: modalState.eventId,
              role_needed: tmRole,
              message: tmMsg.trim(),
              contact_info: tmContact.trim(),
            });
          }}
        >
          <div className="form-group">
            <label className="form-label">Role Needed</label>
            <select
              id="tm-form-role"
              className="form-select"
              value={tmRole}
              onChange={(e) => setTmRole(e.target.value)}
            >
              <option value="Frontend Dev">Frontend Dev</option>
              <option value="Backend Dev">Backend Dev</option>
              <option value="Designer">UI/UX Designer</option>
              <option value="ML/AI Specialist">ML / AI Specialist</option>
              <option value="Fullstack">Fullstack Dev</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Short Message &amp; Project Idea</label>
            <textarea
              id="tm-form-msg"
              className="form-textarea"
              placeholder="Briefly describe what you're building and what skills you are looking for..."
              value={tmMsg}
              onChange={(e) => setTmMsg(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Contact Info (Email / Discord / Phone)
            </label>
            <input
              type="text"
              id="tm-form-contact"
              className="form-input"
              value={tmContact}
              onChange={(e) => setTmContact(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-violet"
            style={{ width: "100%" }}
          >
            Post Teammate Card
          </button>
        </form>
      )}

      {modalState.kind === "reportAbuse" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitReportAbuse({
              content_type: modalState.contentType,
              content_id: modalState.contentId,
              content_summary: modalState.snippet,
              reason: reportReason,
            });
          }}
        >
          <div className="form-group">
            <label className="form-label">Reason for Reporting</label>
            <select
              id="report-form-reason"
              className="form-select"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            >
              <option value="Offensive / Inappropriate Language">
                Offensive / Inappropriate Language
              </option>
              <option value="Fake / Prank Report">Fake / Prank Report</option>
              <option value="Spam / Off-Topic">Spam / Off-Topic</option>
              <option value="Other Policy Violation">
                Other Policy Violation
              </option>
            </select>
          </div>
          <button
            type="submit"
            className="btn btn-rose"
            style={{ width: "100%" }}
          >
            Submit Abuse Flag
          </button>
        </form>
      )}

      {modalState.kind === "notifications" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            className="card"
            style={{ background: "var(--bg-subtle)", padding: "12px" }}
          >
            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
              Welcome to CampusConnect!
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Explore Issue Reporter, Educational Exchange, and Competence Hub.
            </div>
          </div>
          <div
            className="card"
            style={{ background: "var(--bg-subtle)", padding: "12px" }}
          >
            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
              Verified University Profile
            </div>
            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Your college email authentication is active in good standing.
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
