/** 平台担保与学习互助业务类型 */

export type ChatType = "support" | "order" | "system";
export type ManualPaymentStatus =
  | "none"
  | "match_confirmed"
  | "awaiting_payment"
  | "payment_submitted"
  | "payment_confirmed";

export type ParentMembership = "free" | "vip";

export type RequestLifecycleStatus =
  | "open"
  | "matching"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled";

export type TutorCurrentStatus = "available" | "assigned" | "busy" | "offline";
export type OrderStatus = "pending" | "in_progress" | "completed" | "cancelled" | "disputed";
export type EscrowStatus = "pending" | "held" | "released" | "refunded";
export type ApplicationStatus = "pending" | "reviewing" | "accepted" | "rejected" | "withdrawn";
export type SupportIntent =
  | "general"
  | "contact_tutor"
  | "contact_parent"
  | "match_request"
  | "complaint"
  | "order_help"
  | "membership_upgrade";
export type ConversationStatus = "open" | "assigned" | "resolved" | "closed";
export type CsQueueStatus = "pending" | "replied" | "completed";
export type ViolationCategory =
  | "private_contact"
  | "no_show"
  | "late_leave"
  | "malicious_cancel"
  | "malicious_complaint"
  | "other";
export type PenaltyAction =
  | "warning"
  | "fee_deduct_30"
  | "ban_7d"
  | "ban_30d"
  | "ban_permanent"
  | "revoke_vip";

export interface Application {
  id: string;
  request_id: string;
  tutor_id: string;
  tutor_profile_id: string | null;
  parent_id: string;
  cover_message: string | null;
  status: ApplicationStatus;
  parent_viewed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportConversation {
  id: string;
  user_id: string;
  intent: SupportIntent;
  status: ConversationStatus;
  related_tutor_id: string | null;
  related_request_id: string | null;
  related_application_id: string | null;
  chat_id: string | null;
  summary: string | null;
  last_message?: string | null;
  last_message_at?: string | null;
  unread_count_user?: number;
  unread_count_admin?: number;
  priority?: number;
  cs_status?: CsQueueStatus;
  payment_status?: ManualPaymentStatus;
  match_amount?: number | null;
  match_lesson_count?: number | null;
  match_schedule?: string | null;
  match_teaching_mode?: "online" | "offline" | "both" | null;
  match_notes?: string | null;
  matched_tutor_id?: string | null;
  payment_submitted_at?: string | null;
  payment_confirmed_at?: string | null;
  payment_confirmed_by?: string | null;
  order_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  parent_id: string;
  tutor_id: string;
  request_id: string | null;
  application_id: string | null;
  amount: number;
  platform_fee: number;
  tutor_income: number;
  lesson_count: number;
  is_trial: boolean;
  status: OrderStatus;
  escrow_status: EscrowStatus;
  support_conversation_id: string | null;
  payment_method?: string | null;
  payment_reference?: string | null;
  payment_confirmed_at?: string | null;
  payment_confirmed_by?: string | null;
  settled_at?: string | null;
  settled_by?: string | null;
  admin_note?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentQrSettings {
  wechatUrl: string;
  alipayUrl: string;
  instructions: string;
}

export interface UserReputation {
  user_id: string;
  score: number;
  violation_count: number;
  completed_orders: number;
  updated_at: string;
}

export interface Violation {
  id: string;
  user_id: string;
  category: ViolationCategory;
  description: string;
  related_order_id: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Penalty {
  id: string;
  user_id: string;
  violation_id: string | null;
  action: PenaltyAction;
  reason: string | null;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface TutorReview {
  id: string;
  order_id: string;
  parent_id: string;
  tutor_user_id: string;
  tutor_profile_id: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface Complaint {
  id: string;
  parent_id: string;
  target_user_id: string | null;
  order_id: string | null;
  reason: string;
  status: "pending" | "approved" | "rejected" | "banned";
  admin_note: string | null;
  created_at: string;
}
