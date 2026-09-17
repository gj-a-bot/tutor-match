import type { ChatType, ParentMembership } from "@/types/platform";

export type UserRole = "parent" | "tutor" | "admin";
export type ContentStatus = "pending" | "approved" | "rejected" | "banned";
export type UnlockStatus = "pending" | "approved" | "rejected";
export type TeachingMode = "online" | "offline" | "both";

export type OrgCertStatus = "none" | "pending" | "approved" | "rejected";

/** 机构需求受众：面向大学生招聘 / 面向家长展示 */
export type OrgRequestAudience = "tutor" | "parent";

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  display_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  wechat: string | null;
  qq: string | null;
  city: string | null;
  is_banned: boolean;
  contact_unlocked: boolean;
  parent_membership?: ParentMembership;
  parent_contact_quota?: number;
  parent_quota_period?: string | null;
  vip_expires_at?: string | null;
  trial_lesson_used?: boolean;
  replacement_count?: number;
  /** 试课不满意换人赠送的免费主动联系次数 */
  replacement_contact_bonus?: number;
  /** 试课不满意退出后普通家长不可再主动联系 */
  proactive_contact_frozen?: boolean;
  ban_until?: string | null;
  org_verified?: boolean;
  org_cert_status?: OrgCertStatus;
  org_name?: string | null;
  org_license_path?: string | null;
  org_authorization_path?: string | null;
  org_cert_submitted_at?: string | null;
  org_cert_reviewed_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface TutorProfile {
  id: string;
  user_id: string;
  name: string;
  school: string;
  major: string | null;
  grade: string | null;
  gender: string | null;
  subjects: string[];
  experience: string | null;
  bio: string | null;
  hourly_rate: number;
  available_times: string | null;
  regions: string[];
  teaching_mode: TeachingMode;
  tags: string[];
  avatar_url: string | null;
  certificate_urls: string[];
  status: ContentStatus;
  view_count: number;
  student_id_url?: string | null;
  student_id_number?: string | null;
  school_verified?: boolean;
  reputation_score?: number;
  order_count?: number;
  completion_rate?: number;
  no_show_count?: number;
  current_status?: import("@/types/platform").TutorCurrentStatus;
  active_order_count?: number;
  completed_order_count?: number;
  max_concurrent_orders?: number;
  response_speed_label?: string | null;
  avg_rating?: number | null;
  /** 简介+经验有效字数（库内生成列，用于列表同分排序） */
  resume_char_count?: number | null;
  /** VIP 家长评星均值向下取整（0=暂无评价） */
  star_level?: number | null;
  is_suspended?: boolean;
  suspended_until?: string | null;
  admin_withdrawn_at?: string | null;
  admin_withdrawn_by?: string | null;
  admin_withdraw_note?: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface ParentRequest {
  id: string;
  user_id: string;
  subject: string;
  grade: string;
  child_gender?: string | null;
  region: string;
  teaching_mode: TeachingMode;
  budget_min: number | null;
  budget_max: number | null;
  lesson_frequency?: number | null;
  lesson_hours?: number | null;
  lesson_frequency_text?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  expected_duration_text?: string | null;
  detailed_address?: string | null;
  expected_duration?: string | null;
  duration_weeks?: number | null;
  duration_type?: "short_term" | "long_term" | null;
  hourly_rate?: number | null;
  estimated_total_price?: number | null;
  platform_service_fee?: number | null;
  tutor_expected_income?: number | null;
  schedule: string | null;
  description: string;
  status: ContentStatus;
  lifecycle_status?: import("@/types/platform").RequestLifecycleStatus;
  assigned_tutor_user_id?: string | null;
  assigned_application_id?: string | null;
  assigned_at?: string | null;
  matching_started_at?: string | null;
  applicant_count?: number;
  closed_at?: string | null;
  admin_withdrawn_at?: string | null;
  admin_withdrawn_by?: string | null;
  admin_withdraw_note?: string | null;
  view_count: number;
  featured_priority?: number;
  trial_fee_policy_ack_at?: string | null;
  is_org_request?: boolean;
  /** 机构需求受众；仅 is_org_request 时有值 */
  org_audience?: OrgRequestAudience | null;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface Chat {
  id: string;
  parent_id: string;
  tutor_id: string;
  tutor_profile_id: string | null;
  request_id: string | null;
  chat_type: ChatType;
  support_conversation_id: string | null;
  order_id: string | null;
  last_message: string | null;
  last_message_at: string;
  created_at: string;
  parent?: Profile;
  tutor?: Profile;
}

export type MessageType =
  | "text"
  | "contact_intent"
  | "system"
  | "card_tutor"
  | "card_request";

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  content_masked: string;
  is_read: boolean;
  message_type?: MessageType | string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  sender?: Profile;
}

export interface UnlockRequest {
  id: string;
  chat_id: string;
  requester_id: string;
  target_id: string;
  status: UnlockStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ParentContactInfo {
  phone: string | null;
  city: string | null;
  unlocked: boolean;
}

export interface Favorite {
  id: string;
  user_id: string;
  tutor_id: string;
  created_at: string;
  tutor_profiles?: TutorProfile;
}
