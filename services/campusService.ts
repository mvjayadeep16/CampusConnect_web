import type {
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
  UserProfile,
} from "@/types/campus";
import {
  getUserProfiles,
  saveCurrentUser,
  saveEduPosts,
  saveEduReplies,
  saveEventInterests,
  saveEvents,
  saveIssues,
  saveIssueUpvotes,
  saveModQueue,
  saveTeammates,
  saveUserProfiles,
} from "./storageService";

export function findDuplicateIssue(
  issues: Issue[],
  category: string,
  building: string,
  description: string
): Issue | undefined {
  const descWords = description
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);

  return issues.find((iss) => {
    if (iss.building === building && iss.category === category) {
      const existingWords = iss.description.toLowerCase().split(/\s+/);
      const matches = descWords.filter((w) => existingWords.includes(w));
      return matches.length >= 2;
    }
    return false;
  });
}

export function createIssueRecord(
  issues: Issue[],
  issueUpvotes: Set<string>,
  currentUser: UserProfile,
  data: PendingIssuePayload
): { issues: Issue[]; issueUpvotes: Set<string>; created: Issue } {
  const newIssue: Issue = {
    id: "iss-" + Date.now(),
    user_id: currentUser.id,
    user_name: currentUser.name,
    user_email: currentUser.email,
    course: data.course,
    building: data.building,
    category: data.category,
    description: data.description,
    photo_url: data.photo_url,
    status: "Reported",
    upvotes_count: 1,
    created_at: new Date().toISOString(),
  };

  const nextIssues = [newIssue, ...issues];
  const nextUpvotes = new Set(issueUpvotes);
  nextUpvotes.add(`${newIssue.id}_${currentUser.id}`);

  saveIssues(nextIssues);
  saveIssueUpvotes(nextUpvotes);

  return { issues: nextIssues, issueUpvotes: nextUpvotes, created: newIssue };
}

export function toggleIssueUpvoteRecord(
  issues: Issue[],
  issueUpvotes: Set<string>,
  currentUser: UserProfile,
  issueId: string
): { issues: Issue[]; issueUpvotes: Set<string>; added: boolean } {
  const key = `${issueId}_${currentUser.id}`;
  const nextUpvotes = new Set(issueUpvotes);
  const hadVote = nextUpvotes.has(key);

  if (hadVote) {
    nextUpvotes.delete(key);
  } else {
    nextUpvotes.add(key);
  }

  const nextIssues = issues.map((iss) => {
    if (iss.id !== issueId) return iss;
    const nextCount = hadVote
      ? Math.max(0, (iss.upvotes_count || 1) - 1)
      : (iss.upvotes_count || 0) + 1;
    return { ...iss, upvotes_count: nextCount };
  });

  saveIssues(nextIssues);
  saveIssueUpvotes(nextUpvotes);

  return { issues: nextIssues, issueUpvotes: nextUpvotes, added: !hadVote };
}

export function updateIssueStatusRecord(
  issues: Issue[],
  issueId: string,
  newStatus: IssueStatus,
  currentUser: UserProfile | null
): {
  issues: Issue[];
  flaggedAuthorName?: string;
  updatedProfiles: Record<string, UserProfile>;
  updatedCurrentUser: UserProfile | null;
} {
  const target = issues.find((i) => i.id === issueId);
  const oldStatus = target?.status;

  const nextIssues = issues.map((iss) =>
    iss.id === issueId ? { ...iss, status: newStatus } : iss
  );
  saveIssues(nextIssues);

  const userProfiles = getUserProfiles();
  let flaggedAuthorName: string | undefined;
  let updatedCurrentUser = currentUser;

  if (
    target &&
    newStatus === "Rejected — Invalid" &&
    oldStatus !== "Rejected — Invalid"
  ) {
    const authorEntry = Object.entries(userProfiles).find(
      ([, p]) => p.id === target.user_id || p.email === target.user_email
    );

    if (authorEntry) {
      const [key, authorProfile] = authorEntry;
      const nextRejectedCount = (authorProfile.rejected_reports_count || 0) + 1;
      const nextIsFlagged =
        nextRejectedCount >= 3 ? true : authorProfile.is_flagged;

      const updatedAuthor: UserProfile = {
        ...authorProfile,
        rejected_reports_count: nextRejectedCount,
        is_flagged: nextIsFlagged,
      };

      userProfiles[key] = updatedAuthor;
      saveUserProfiles(userProfiles);

      if (nextRejectedCount >= 3) {
        flaggedAuthorName = updatedAuthor.name;
      }

      if (currentUser && currentUser.email === updatedAuthor.email) {
        updatedCurrentUser = updatedAuthor;
        saveCurrentUser(updatedAuthor);
      }
    }
  }

  return {
    issues: nextIssues,
    flaggedAuthorName,
    updatedProfiles: userProfiles,
    updatedCurrentUser,
  };
}

export function createEduPostRecord(
  eduPosts: EduPost[],
  currentUser: UserProfile,
  payload: {
    type: EduPostType;
    company_name: string;
    role_position: string;
    topics: string[];
    categories: string[];
    description: string;
  }
): EduPost[] {
  const now = new Date().toISOString();
  const newPost: EduPost = {
    id: "edu-" + Date.now(),
    user_id: currentUser.id,
    user_name: currentUser.name,
    user_role: currentUser.role,
    type: payload.type,
    company_name: payload.company_name,
    role_position: payload.role_position,
    topics: payload.topics.length ? payload.topics : ["General"],
    categories: payload.categories,
    description: payload.description,
    is_verified: false,
    is_outdated: false,
    created_at: now,
    updated_at: now,
  };

  const nextPosts = [newPost, ...eduPosts];
  saveEduPosts(nextPosts);
  return nextPosts;
}

export function addEduReplyRecord(
  eduReplies: EduReply[],
  currentUser: UserProfile,
  postId: string,
  content: string
): EduReply[] {
  const reply: EduReply = {
    id: "rep-" + Date.now(),
    post_id: postId,
    user_id: currentUser.id,
    user_name: `${currentUser.name} (${currentUser.role})`,
    user_role: currentUser.role,
    content,
    created_at: new Date().toISOString(),
  };

  const nextReplies = [...eduReplies, reply];
  saveEduReplies(nextReplies);
  return nextReplies;
}

export function toggleEduPostVerifiedRecord(
  eduPosts: EduPost[],
  postId: string
): { eduPosts: EduPost[]; isNowVerified: boolean } {
  let isNowVerified = false;
  const nextPosts = eduPosts.map((p) => {
    if (p.id !== postId) return p;
    isNowVerified = !p.is_verified;
    return { ...p, is_verified: isNowVerified };
  });
  saveEduPosts(nextPosts);
  return { eduPosts: nextPosts, isNowVerified };
}

export function submitEditSuggestionRecord(
  moderationQueue: ModerationItem[],
  currentUser: UserProfile,
  postId: string,
  suggestionText: string
): ModerationItem[] {
  const nextQueue: ModerationItem[] = [
    ...moderationQueue,
    {
      id: "mod-" + Date.now(),
      content_type: "edu_post",
      content_id: postId,
      content_summary: `Edit suggestion: "${suggestionText.slice(0, 40)}..."`,
      reported_by: currentUser.id,
      reporter_name: currentUser.name,
      reason: `Outdated / Edit Suggestion: ${suggestionText}`,
      status: "Pending",
      created_at: new Date().toISOString(),
    },
  ];
  saveModQueue(nextQueue);
  return nextQueue;
}

export function toggleEventInterestRecord(
  eventInterests: Set<string>,
  currentUser: UserProfile,
  eventId: string
): { eventInterests: Set<string>; added: boolean } {
  const key = `${eventId}_${currentUser.id}`;
  const next = new Set(eventInterests);
  const had = next.has(key);
  if (had) {
    next.delete(key);
  } else {
    next.add(key);
  }
  saveEventInterests(next);
  return { eventInterests: next, added: !had };
}

export function createEventRecord(
  events: CampusEvent[],
  currentUser: UserProfile,
  payload: {
    title: string;
    type: EventType;
    domains: string[];
    event_date: string;
    team_size: string;
    description: string;
  }
): CampusEvent[] {
  const newEvt: CampusEvent = {
    id: "evt-" + Date.now(),
    created_by: currentUser.id,
    title: payload.title,
    type: payload.type,
    domains: payload.domains,
    event_date: payload.event_date,
    team_size: payload.team_size,
    description: payload.description,
    created_at: new Date().toISOString(),
  };
  const nextEvents = [newEvt, ...events];
  saveEvents(nextEvents);
  return nextEvents;
}

export function createTeammateRequestRecord(
  teammateRequests: TeammateRequest[],
  currentUser: UserProfile,
  payload: {
    event_id: string;
    role_needed: string;
    message: string;
    contact_info: string;
  }
): TeammateRequest[] {
  const req: TeammateRequest = {
    id: "tm-" + Date.now(),
    event_id: payload.event_id,
    user_id: currentUser.id,
    user_name: currentUser.name,
    role_needed: payload.role_needed,
    message: payload.message,
    contact_info: payload.contact_info,
    created_at: new Date().toISOString(),
  };
  const next = [req, ...teammateRequests];
  saveTeammates(next);
  return next;
}

export function submitAbuseReportRecord(
  moderationQueue: ModerationItem[],
  currentUser: UserProfile,
  payload: {
    content_type: ModerationContentType;
    content_id: string;
    content_summary: string;
    reason: string;
  }
): ModerationItem[] {
  const nextQueue: ModerationItem[] = [
    ...moderationQueue,
    {
      id: "mod-" + Date.now(),
      content_type: payload.content_type,
      content_id: payload.content_id,
      content_summary: payload.content_summary,
      reported_by: currentUser.id,
      reporter_name: currentUser.name,
      reason: payload.reason,
      status: "Pending",
      created_at: new Date().toISOString(),
    },
  ];
  saveModQueue(nextQueue);
  return nextQueue;
}

export function actOnModerationItemRecord(
  moderationQueue: ModerationItem[],
  issues: Issue[],
  eduPosts: EduPost[],
  itemId: string,
  action: "Approve" | "Remove" | "Warn"
): {
  moderationQueue: ModerationItem[];
  issues: Issue[];
  eduPosts: EduPost[];
} {
  const target = moderationQueue.find((i) => i.id === itemId);
  let nextIssues = issues;
  let nextEduPosts = eduPosts;

  if (target && action === "Remove") {
    if (target.content_type === "issue") {
      nextIssues = issues.filter((i) => i.id !== target.content_id);
      saveIssues(nextIssues);
    } else if (target.content_type === "edu_post") {
      nextEduPosts = eduPosts.filter((p) => p.id !== target.content_id);
      saveEduPosts(nextEduPosts);
    }
  }

  const nextQueue = moderationQueue.filter((i) => i.id !== itemId);
  saveModQueue(nextQueue);

  return {
    moderationQueue: nextQueue,
    issues: nextIssues,
    eduPosts: nextEduPosts,
  };
}

export function resetUserFlagRecord(
  email: string,
  currentUser: UserProfile | null
): {
  clearedUserName?: string;
  updatedProfiles: Record<string, UserProfile>;
  updatedCurrentUser: UserProfile | null;
} {
  const userProfiles = getUserProfiles();
  const target = userProfiles[email];
  let updatedCurrentUser = currentUser;

  if (!target) {
    return { updatedProfiles: userProfiles, updatedCurrentUser };
  }

  const cleared: UserProfile = {
    ...target,
    is_flagged: false,
    rejected_reports_count: 0,
  };

  userProfiles[email] = cleared;
  saveUserProfiles(userProfiles);

  if (currentUser && currentUser.email === cleared.email) {
    updatedCurrentUser = cleared;
    saveCurrentUser(cleared);
  }

  return {
    clearedUserName: cleared.name,
    updatedProfiles: userProfiles,
    updatedCurrentUser,
  };
}
