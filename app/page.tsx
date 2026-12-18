"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AuthView } from "@/components/AuthView";
import {
  CampusModals,
  type ActiveModalState,
} from "@/components/CampusModals";
import { CompetenceView } from "@/components/CompetenceView";
import { DashboardView } from "@/components/DashboardView";
import { ExchangeView } from "@/components/ExchangeView";
import { IssuesView } from "@/components/IssuesView";
import { ModerationView } from "@/components/ModerationView";
import { Navbar } from "@/components/Navbar";
import { ProfileView } from "@/components/ProfileView";
import { ToastContainer } from "@/components/ToastContainer";
import {
  completeGoogleOnboarding,
  fetchProfileForSession,
  logoutUser,
  resolveSupabaseSessionProfile,
  signInWithGoogle,
} from "@/services/authService";
import {
  actOnModerationItemRecord,
  addEduReplyRecord,
  createEduPostRecord,
  createEventRecord,
  createIssueRecord,
  createTeammateRequestRecord,
  findDuplicateIssue,
  resetUserFlagRecord,
  submitAbuseReportRecord,
  submitEditSuggestionRecord,
  toggleEduPostVerifiedRecord,
  toggleEventInterestRecord,
  toggleIssueUpvoteRecord,
  updateIssueStatusRecord,
} from "@/services/campusService";
import { checkProfanity } from "@/services/profanityService";
import { loadOrSeedStore } from "@/services/storageService";
import { getSupabaseClient } from "@/services/supabaseClient";
import type {
  AppSection,
  CampusEvent,
  EduPost,
  EduPostType,
  EduReply,
  EventType,
  Issue,
  IssueStatus,
  ModerationContentType,
  ModerationItem,
  PendingIssuePayload,
  TeammateRequest,
  ToastMessage,
  ToastType,
  UserProfile,
  UserRole,
} from "@/types/campus";

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [onboardingUser, setOnboardingUser] = useState<UserProfile | null>(
    null
  );
  const [userProfiles, setUserProfiles] = useState<Record<string, UserProfile>>(
    {}
  );
  const [activeSection, setActiveSection] = useState<AppSection>("auth");
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [issues, setIssues] = useState<Issue[]>([]);
  const [issueUpvotes, setIssueUpvotes] = useState<Set<string>>(new Set());
  const [eduPosts, setEduPosts] = useState<EduPost[]>([]);
  const [eduReplies, setEduReplies] = useState<EduReply[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [eventInterests, setEventInterests] = useState<Set<string>>(new Set());
  const [teammateRequests, setTeammateRequests] = useState<TeammateRequest[]>(
    []
  );
  const [moderationQueue, setModerationQueue] = useState<ModerationItem[]>([]);

  const [modalState, setModalState] = useState<ActiveModalState>({
    kind: "none",
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, leaving: true } : t))
      );
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 300);
    }, 4000);
  }, []);

  const applyResolvedProfile = useCallback(
    (profile: UserProfile | null) => {
      if (!profile) {
        setCurrentUser(null);
        setOnboardingUser(null);
        setActiveSection("auth");
        return;
      }

      setUserProfiles((prev) => ({
        ...prev,
        [profile.email.toLowerCase()]: profile,
      }));

      if (profile.profile_completed === false) {
        setCurrentUser(null);
        setOnboardingUser(profile);
        setActiveSection("auth");
        return;
      }

      setOnboardingUser(null);
      setCurrentUser(profile);
      setActiveSection((prev) => (prev === "auth" ? "dashboard" : prev));
    },
    []
  );

  useEffect(() => {
    const hydrated = loadOrSeedStore();
    setUserProfiles(hydrated.userProfiles);
    setIssues(hydrated.issues);
    setIssueUpvotes(hydrated.issueUpvotes);
    setEduPosts(hydrated.eduPosts);
    setEduReplies(hydrated.eduReplies);
    setEvents(hydrated.events);
    setEventInterests(hydrated.eventInterests);
    setTeammateRequests(hydrated.teammateRequests);
    setModerationQueue(hydrated.moderationQueue);

    let active = true;

    resolveSupabaseSessionProfile().then((res) => {
      if (!active) return;
      if (res.error) {
        setAuthError(res.error);
        showToast(res.error, "error");
      }
      applyResolvedProfile(res.user);
    });

    const supabase = getSupabaseClient();
    const authSubscription = supabase?.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;
        if (event === "SIGNED_OUT" || !session?.user) {
          applyResolvedProfile(null);
          return;
        }
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          setTimeout(async () => {
            if (!active) return;
            const res = await fetchProfileForSession(session);
            if (!active) return;
            if (res.error) {
              setAuthError(res.error);
            } else {
              setAuthError(null);
            }
            applyResolvedProfile(res.user);
          }, 0);
        }
      }
    );

    return () => {
      active = false;
      authSubscription?.data.subscription.unsubscribe();
    };
  }, [applyResolvedProfile, showToast]);

  const navigateTo = useCallback(
    (sectionId: AppSection) => {
      if (!currentUser && sectionId !== "auth") {
        setActiveSection("auth");
        return;
      }
      if (sectionId === "moderation" && !currentUser?.is_admin) {
        setActiveSection("dashboard");
        return;
      }
      setActiveSection(sectionId);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [currentUser]
  );

  // --- Google OAuth & Onboarding handlers ---
  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsAuthSubmitting(true);
    const res = await signInWithGoogle();
    if (!res.ok) {
      setIsAuthSubmitting(false);
      const msg = res.error || "Google Sign-In failed.";
      setAuthError(msg);
      showToast(msg, "error");
    }
  };

  const handleCompleteOnboarding = async (payload: {
    name: string;
    course: string;
    year: string;
    role: Extract<UserRole, "Student" | "Senior/Alumni">;
  }) => {
    if (!onboardingUser) return;
    setAuthError(null);
    setIsAuthSubmitting(true);
    const res = await completeGoogleOnboarding(onboardingUser.id, payload);
    setIsAuthSubmitting(false);

    if (!res.ok || !res.user) {
      const msg = res.error || "Could not complete profile setup.";
      setAuthError(msg);
      showToast(msg, "error");
      return;
    }

    setOnboardingUser(null);
    setCurrentUser(res.user);
    setUserProfiles((prev) => ({
      ...prev,
      [res.user!.email.toLowerCase()]: res.user!,
    }));
    showToast(`Welcome to CampusConnect, ${res.user.name}!`, "success");
    setActiveSection("dashboard");
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setOnboardingUser(null);
    setAuthError(null);
    setActiveSection("auth");
    showToast("Logged out successfully.", "info");
  };

  // --- Module 1: Issue Reporter handlers ---
  const handleSubmitNewIssue = (payload: PendingIssuePayload) => {
    if (!currentUser) return;

    const profanity = checkProfanity(payload.description);
    if (profanity.contains) {
      showToast(
        "Inappropriate content detected. Please remove prohibited language.",
        "error"
      );
      return;
    }

    const duplicate = findDuplicateIssue(
      issues,
      payload.category,
      payload.building,
      payload.description
    );
    if (duplicate) {
      setModalState({
        kind: "duplicateIssue",
        duplicate,
        pendingData: payload,
      });
      return;
    }

    const result = createIssueRecord(issues, issueUpvotes, currentUser, payload);
    setIssues(result.issues);
    setIssueUpvotes(result.issueUpvotes);
    setModalState({ kind: "none" });
    showToast("Issue reported successfully!", "success");
  };

  const handleForceSubmitDuplicate = (pendingData: PendingIssuePayload) => {
    if (!currentUser) return;
    const result = createIssueRecord(
      issues,
      issueUpvotes,
      currentUser,
      pendingData
    );
    setIssues(result.issues);
    setIssueUpvotes(result.issueUpvotes);
    setModalState({ kind: "none" });
    showToast("Issue reported successfully!", "success");
  };

  const handleToggleUpvote = (issueId: string) => {
    if (!currentUser) {
      showToast("Please log in to upvote issues.", "error");
      return;
    }
    const result = toggleIssueUpvoteRecord(
      issues,
      issueUpvotes,
      currentUser,
      issueId
    );
    setIssues(result.issues);
    setIssueUpvotes(result.issueUpvotes);
    showToast(
      result.added ? "Issue upvoted!" : "Upvote removed",
      result.added ? "success" : "info"
    );
  };

  const handleUpvoteAndCloseDuplicate = (issueId: string) => {
    handleToggleUpvote(issueId);
    setModalState({ kind: "none" });
  };

  const handleAdminStatusChange = (issueId: string, newStatus: IssueStatus) => {
    const result = updateIssueStatusRecord(
      issues,
      issueId,
      newStatus,
      currentUser
    );
    setIssues(result.issues);
    setUserProfiles(result.updatedProfiles);
    setCurrentUser(result.updatedCurrentUser);

    if (result.flaggedAuthorName) {
      showToast(
        `User ${result.flaggedAuthorName} flagged for admin review (3 rejected reports)!`,
        "error"
      );
    }
    showToast(`Issue status updated to ${newStatus}`, "success");
  };

  // --- Module 2: Educational Exchange handlers ---
  const handleOpenNewEduModal = (defaultType: EduPostType) => {
    const isSenior = Boolean(
      currentUser?.role.includes("Senior") || currentUser?.is_admin
    );
    if (defaultType === "Experience" && !isSenior) {
      showToast(
        'Only Senior/Alumni role accounts can post "Experience" content.',
        "error"
      );
      return;
    }
    setModalState({ kind: "newEduPost", defaultType });
  };

  const handleSubmitEduPost = (payload: {
    type: EduPostType;
    company_name: string;
    role_position: string;
    topics: string[];
    categories: string[];
    description: string;
  }): boolean => {
    if (!currentUser) return false;

    if (payload.categories.length === 0) {
      showToast(
        "Category enforcement failed: Every post MUST be tagged with at least one category tag (#Company, #Aptitude, #Coding, #HR, #Technical).",
        "error"
      );
      return false;
    }

    const profanity = checkProfanity(payload.description);
    if (profanity.contains) {
      showToast(
        "Inappropriate language detected. Submission blocked.",
        "error"
      );
      return false;
    }

    if (payload.type === "Request" && payload.company_name) {
      const duplicate = eduPosts.find(
        (p) =>
          p.type === "Request" &&
          p.company_name &&
          p.company_name.toLowerCase() === payload.company_name.toLowerCase()
      );
      if (duplicate) {
        showToast(
          `Similar existing thread for ${payload.company_name} found! Suggest replying to existing thread.`,
          "info"
        );
      }
    }

    const nextPosts = createEduPostRecord(eduPosts, currentUser, payload);
    setEduPosts(nextPosts);
    setModalState({ kind: "none" });
    showToast("Post published successfully!", "success");
    return true;
  };

  const handlePostReply = (postId: string, content: string): boolean => {
    if (!currentUser) return false;
    const profanity = checkProfanity(content);
    if (profanity.contains) {
      showToast("Inappropriate reply text detected.", "error");
      return false;
    }
    const nextReplies = addEduReplyRecord(
      eduReplies,
      currentUser,
      postId,
      content
    );
    setEduReplies(nextReplies);
    showToast("Reply added!", "success");
    return true;
  };

  const handleToggleVerified = (postId: string) => {
    const result = toggleEduPostVerifiedRecord(eduPosts, postId);
    setEduPosts(result.eduPosts);
    showToast(
      result.isNowVerified
        ? "Post marked as Verified!"
        : "Verification removed.",
      "success"
    );
  };

  const handleSubmitSuggestEdit = (postId: string, text: string) => {
    if (!currentUser || !text) return;
    const nextQueue = submitEditSuggestionRecord(
      moderationQueue,
      currentUser,
      postId,
      text
    );
    setModerationQueue(nextQueue);
    setModalState({ kind: "none" });
    showToast("Suggestion sent to admin review queue!", "success");
  };

  // --- Module 3: Competence Hub handlers ---
  const handleToggleInterest = (eventId: string) => {
    if (!currentUser) return;
    const result = toggleEventInterestRecord(
      eventInterests,
      currentUser,
      eventId
    );
    setEventInterests(result.eventInterests);
    showToast(
      result.added ? "Marked as Interested!" : "Removed from interested list.",
      result.added ? "success" : "info"
    );
  };

  const handleSubmitNewEvent = (payload: {
    title: string;
    type: EventType;
    domains: string[];
    event_date: string;
    team_size: string;
    description: string;
  }) => {
    if (!currentUser) return;
    const nextEvents = createEventRecord(events, currentUser, payload);
    setEvents(nextEvents);
    setModalState({ kind: "none" });
    showToast("Event published successfully!", "success");
  };

  const handleSubmitTeammate = (payload: {
    event_id: string;
    role_needed: string;
    message: string;
    contact_info: string;
  }) => {
    if (!currentUser) return;
    const nextTeammates = createTeammateRequestRecord(
      teammateRequests,
      currentUser,
      payload
    );
    setTeammateRequests(nextTeammates);
    setModalState({ kind: "none" });
    showToast("Teammate card posted!", "success");
  };

  // --- Moderation handlers ---
  const handleOpenReportAbuse = (
    contentType: ModerationContentType,
    contentId: string,
    snippet: string
  ) => {
    setModalState({
      kind: "reportAbuse",
      contentType,
      contentId,
      snippet,
    });
  };

  const handleSubmitReportAbuse = (payload: {
    content_type: ModerationContentType;
    content_id: string;
    content_summary: string;
    reason: string;
  }) => {
    if (!currentUser) return;
    const nextQueue = submitAbuseReportRecord(
      moderationQueue,
      currentUser,
      payload
    );
    setModerationQueue(nextQueue);
    setModalState({ kind: "none" });
    showToast("Content flagged for admin review.", "info");
  };

  const handleActOnModItem = (
    itemId: string,
    action: "Approve" | "Remove" | "Warn"
  ) => {
    const result = actOnModerationItemRecord(
      moderationQueue,
      issues,
      eduPosts,
      itemId,
      action
    );
    setModerationQueue(result.moderationQueue);
    setIssues(result.issues);
    setEduPosts(result.eduPosts);
    showToast(`Item action (${action}) completed.`, "success");
  };

  const handleResetUserFlag = (email: string) => {
    const result = resetUserFlagRecord(email, currentUser);
    setUserProfiles(result.updatedProfiles);
    setCurrentUser(result.updatedCurrentUser);
    if (result.clearedUserName) {
      showToast(
        `Cleared flags and reset rejection count for ${result.clearedUserName}`,
        "success"
      );
    }
  };

  const handleWarnUser = (email: string) => {
    showToast(`Official administrative warning dispatched to ${email}`, "info");
  };

  return (
    <>
      <Navbar
        currentUser={currentUser}
        activeSection={activeSection}
        onNavigate={navigateTo}
        onOpenNotifications={() => setModalState({ kind: "notifications" })}
        onLogout={handleLogout}
      />

      <main
        className="container"
        style={{ flexGrow: 1, paddingBottom: "60px" }}
      >
        <AuthView
          active={activeSection === "auth"}
          isSubmitting={isAuthSubmitting}
          authError={authError}
          onboardingUser={onboardingUser}
          onGoogleSignIn={handleGoogleSignIn}
          onCompleteOnboarding={handleCompleteOnboarding}
          onSwitchAccount={handleLogout}
        />

        <DashboardView
          active={activeSection === "dashboard"}
          currentUser={currentUser}
          issuesCount={issues.length}
          postsCount={eduPosts.length}
          eventsCount={events.length}
          onNavigate={navigateTo}
        />

        <IssuesView
          active={activeSection === "issues"}
          currentUser={currentUser}
          issues={issues}
          issueUpvotes={issueUpvotes}
          onOpenNewIssueModal={() => setModalState({ kind: "newIssue" })}
          onToggleUpvote={handleToggleUpvote}
          onAdminStatusChange={handleAdminStatusChange}
          onOpenReportAbuse={handleOpenReportAbuse}
        />

        <ExchangeView
          active={activeSection === "exchange"}
          currentUser={currentUser}
          eduPosts={eduPosts}
          eduReplies={eduReplies}
          onOpenNewEduModal={handleOpenNewEduModal}
          onPostReply={handlePostReply}
          onToggleVerified={handleToggleVerified}
          onOpenSuggestEdit={(postId) =>
            setModalState({ kind: "suggestEdit", postId })
          }
          onOpenReportAbuse={handleOpenReportAbuse}
        />

        <CompetenceView
          active={activeSection === "competence"}
          currentUser={currentUser}
          events={events}
          eventInterests={eventInterests}
          teammateRequests={teammateRequests}
          onOpenNewEventModal={() => setModalState({ kind: "newEvent" })}
          onToggleInterest={handleToggleInterest}
          onOpenTeammateModal={(eventId) =>
            setModalState({ kind: "teammateRequest", eventId })
          }
        />

        <ModerationView
          active={activeSection === "moderation"}
          moderationQueue={moderationQueue}
          userProfiles={userProfiles}
          onActOnModItem={handleActOnModItem}
          onResetUserFlag={handleResetUserFlag}
          onWarnUser={handleWarnUser}
        />

        <ProfileView
          active={activeSection === "profile"}
          currentUser={currentUser}
        />
      </main>

      <CampusModals
        modalState={modalState}
        currentUser={currentUser}
        onClose={() => setModalState({ kind: "none" })}
        onSubmitNewIssue={handleSubmitNewIssue}
        onUpvoteAndCloseDuplicate={handleUpvoteAndCloseDuplicate}
        onForceSubmitDuplicate={handleForceSubmitDuplicate}
        onSubmitEduPost={handleSubmitEduPost}
        onSubmitSuggestEdit={handleSubmitSuggestEdit}
        onSubmitNewEvent={handleSubmitNewEvent}
        onSubmitTeammate={handleSubmitTeammate}
        onSubmitReportAbuse={handleSubmitReportAbuse}
      />

      <ToastContainer toasts={toasts} />
    </>
  );
}
