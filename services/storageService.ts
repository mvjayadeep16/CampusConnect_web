import type {
  CampusEvent,
  EduPost,
  EduReply,
  Issue,
  ModerationItem,
  TeammateRequest,
  UserProfile,
} from "@/types/campus";
import {
  getDefaultEduPosts,
  getDefaultEduReplies,
  getDefaultEvents,
  getDefaultIssues,
  getDefaultTeammates,
  getDefaultUserProfiles,
} from "./seedData";

export const STORAGE_KEYS = {
  USER_PROFILES: "cc_user_profiles",
  CURRENT_USER: "cc_current_user",
  ISSUES: "cc_issues",
  ISSUE_UPVOTES: "cc_issue_upvotes",
  EDU_POSTS: "cc_edu_posts",
  EDU_REPLIES: "cc_edu_replies",
  EVENTS: "cc_events",
  TEAMMATES: "cc_teammates",
  MOD_QUEUE: "cc_mod_queue",
  EVENT_INTERESTS: "cc_event_interests",
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readJson<T>(key: string): T | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export interface HydratedStore {
  currentUser: UserProfile | null;
  userProfiles: Record<string, UserProfile>;
  issues: Issue[];
  issueUpvotes: Set<string>;
  eduPosts: EduPost[];
  eduReplies: EduReply[];
  events: CampusEvent[];
  eventInterests: Set<string>;
  teammateRequests: TeammateRequest[];
  moderationQueue: ModerationItem[];
}

/**
 * Loads all CampusConnect collections from localStorage, seeding initial
 * demonstration data when keys are missing (identical to original script.js).
 */
export function loadOrSeedStore(): HydratedStore {
  let userProfiles = readJson<Record<string, UserProfile>>(STORAGE_KEYS.USER_PROFILES);
  if (!userProfiles) {
    userProfiles = getDefaultUserProfiles();
    writeJson(STORAGE_KEYS.USER_PROFILES, userProfiles);
  }

  let issues = readJson<Issue[]>(STORAGE_KEYS.ISSUES);
  if (!issues) {
    issues = getDefaultIssues();
    writeJson(STORAGE_KEYS.ISSUES, issues);
  }

  let eduPosts = readJson<EduPost[]>(STORAGE_KEYS.EDU_POSTS);
  if (!eduPosts) {
    eduPosts = getDefaultEduPosts();
    writeJson(STORAGE_KEYS.EDU_POSTS, eduPosts);
  }

  let eduReplies = readJson<EduReply[]>(STORAGE_KEYS.EDU_REPLIES);
  if (!eduReplies) {
    eduReplies = getDefaultEduReplies();
    writeJson(STORAGE_KEYS.EDU_REPLIES, eduReplies);
  }

  let events = readJson<CampusEvent[]>(STORAGE_KEYS.EVENTS);
  if (!events) {
    events = getDefaultEvents();
    writeJson(STORAGE_KEYS.EVENTS, events);
  }

  let teammateRequests = readJson<TeammateRequest[]>(STORAGE_KEYS.TEAMMATES);
  if (!teammateRequests) {
    teammateRequests = getDefaultTeammates();
    writeJson(STORAGE_KEYS.TEAMMATES, teammateRequests);
  }

  const moderationQueue = readJson<ModerationItem[]>(STORAGE_KEYS.MOD_QUEUE) ?? [];
  const savedUpvotes = readJson<string[]>(STORAGE_KEYS.ISSUE_UPVOTES) ?? [];
  const savedInterests = readJson<string[]>(STORAGE_KEYS.EVENT_INTERESTS) ?? [];
  const currentUser = readJson<UserProfile>(STORAGE_KEYS.CURRENT_USER);

  return {
    currentUser,
    userProfiles,
    issues,
    issueUpvotes: new Set(savedUpvotes),
    eduPosts,
    eduReplies,
    events,
    eventInterests: new Set(savedInterests),
    teammateRequests,
    moderationQueue,
  };
}

export function getUserProfiles(): Record<string, UserProfile> {
  return readJson<Record<string, UserProfile>>(STORAGE_KEYS.USER_PROFILES) ?? {};
}

export function saveUserProfiles(profiles: Record<string, UserProfile>): void {
  writeJson(STORAGE_KEYS.USER_PROFILES, profiles);
}

export function saveCurrentUser(user: UserProfile | null): void {
  if (!isBrowser()) return;
  if (user) {
    writeJson(STORAGE_KEYS.CURRENT_USER, user);
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  }
}

export function saveIssues(issues: Issue[]): void {
  writeJson(STORAGE_KEYS.ISSUES, issues);
}

export function saveIssueUpvotes(upvotes: Set<string>): void {
  writeJson(STORAGE_KEYS.ISSUE_UPVOTES, Array.from(upvotes));
}

export function saveEduPosts(posts: EduPost[]): void {
  writeJson(STORAGE_KEYS.EDU_POSTS, posts);
}

export function saveEduReplies(replies: EduReply[]): void {
  writeJson(STORAGE_KEYS.EDU_REPLIES, replies);
}

export function saveEvents(events: CampusEvent[]): void {
  writeJson(STORAGE_KEYS.EVENTS, events);
}

export function saveEventInterests(interests: Set<string>): void {
  writeJson(STORAGE_KEYS.EVENT_INTERESTS, Array.from(interests));
}

export function saveTeammates(teammates: TeammateRequest[]): void {
  writeJson(STORAGE_KEYS.TEAMMATES, teammates);
}

export function saveModQueue(queue: ModerationItem[]): void {
  writeJson(STORAGE_KEYS.MOD_QUEUE, queue);
}
