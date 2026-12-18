export type UserRole = "Student" | "Senior/Alumni" | "Admin";

export type AppSection =
  | "auth"
  | "dashboard"
  | "issues"
  | "exchange"
  | "competence"
  | "moderation"
  | "profile";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password?: string;
  course: string;
  year: string;
  role: UserRole;
  is_admin: boolean;
  rejected_reports_count: number;
  is_flagged: boolean;
  profile_completed?: boolean;
}

export type IssueStatus =
  | "Reported"
  | "Acknowledged"
  | "In Progress"
  | "Fixed"
  | "Rejected — Invalid";

export interface Issue {
  id: string;
  user_id: string;
  user_name: string;
  user_email?: string;
  course: string;
  building: string;
  category: string;
  description: string;
  photo_url?: string | null;
  status: IssueStatus;
  upvotes_count: number;
  created_at: string;
}

export type EduPostType = "Experience" | "Request";

export interface EduPost {
  id: string;
  user_id: string;
  user_name: string;
  user_role: string;
  type: EduPostType;
  company_name?: string;
  role_position?: string;
  topics: string[];
  categories: string[];
  description: string;
  is_verified: boolean;
  is_outdated: boolean;
  created_at: string;
  updated_at: string;
}

export interface EduReply {
  id: string;
  post_id: string;
  user_id: string;
  user_name: string;
  user_role: string;
  content: string;
  created_at: string;
}

export type EventType = "Hackathon" | "Workshop";

export interface CampusEvent {
  id: string;
  created_by: string;
  title: string;
  type: EventType;
  domains: string[];
  event_date: string;
  team_size: string;
  description: string;
  created_at: string;
}

export interface TeammateRequest {
  id: string;
  event_id: string;
  user_id: string;
  user_name: string;
  role_needed: string;
  message: string;
  contact_info: string;
  created_at: string;
}

export type ModerationContentType = "issue" | "edu_post" | "edu_reply";

export interface ModerationItem {
  id: string;
  content_type: ModerationContentType;
  content_id: string;
  content_summary: string;
  reported_by: string;
  reporter_name: string;
  reason: string;
  status: "Pending" | "Approved" | "Removed" | "Warned";
  created_at: string;
}

export type ToastType = "info" | "success" | "error";

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
  leaving?: boolean;
}

export interface PendingIssuePayload {
  course: string;
  building: string;
  category: string;
  photo_url: string;
  description: string;
}
