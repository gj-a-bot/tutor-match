import type { ManualPaymentStatus } from "@/types/platform";

export type CsMatchTicket = {
  id: string;
  user_id: string;
  intent: string;
  status: string;
  payment_status: ManualPaymentStatus;
  match_amount: number | null;
  match_schedule: string | null;
  match_lesson_count: number | null;
  match_teaching_mode: string | null;
  matched_tutor_id: string | null;
  related_tutor_id: string | null;
  related_request_id: string | null;
  related_application_id?: string | null;
  chat_id: string | null;
  order_id: string | null;
  summary: string | null;
  profiles?: { display_name: string | null; email: string | null };
  tutor_profile?: CsTutorBrief | null;
  related_request?: CsLinkedRequest | null;
};

export type CsTutorBrief = {
  id: string;
  user_id: string;
  name: string;
  school: string;
  major: string | null;
  subjects: string[];
  hourly_rate: number;
  current_status?: string | null;
  active_order_count?: number | null;
  max_concurrent_orders?: number | null;
};

export type CsLinkedRequest = {
  id: string;
  subject: string;
  grade: string;
  region: string;
  budget_min: number | null;
  budget_max: number | null;
  estimated_total_price?: number | null;
  tutor_expected_income?: number | null;
  expected_duration?: string | null;
  schedule: string | null;
  teaching_mode: string;
  lifecycle_status?: string | null;
  assigned_tutor_user_id?: string | null;
  admin_withdrawn_at?: string | null;
};

export type CsEscrowOrderRow = {
  id: string;
  parent_id: string;
  tutor_id: string;
  amount: number;
  platform_fee: number;
  tutor_income: number;
  status: string;
  escrow_status: string;
  is_trial?: boolean;
  information_fee_amount?: number | null;
  trial_unsatisfied_settled_at?: string | null;
  trial_outcome?: "replace" | "exit" | null;
  trial_platform_retention?: number | null;
  trial_parent_refund?: number | null;
  payment_confirmed_at: string | null;
  settled_at: string | null;
};

export type CsMatchDraft = {
  amount: string;
  schedule: string;
  mode: string;
  lessons: string;
};
