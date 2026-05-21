import type { SupabaseClient } from "@supabase/supabase-js";
import type { OrderStatus, EscrowStatus } from "@/types/platform";
import { calcOrderSplit, getPlatformFeeRate } from "@/lib/platform/settings";
import { safeQuery } from "@/lib/supabase/safe-query";

export interface CreateOrderInput {
  parentId: string;
  tutorId: string;
  amount: number;
  lessonCount?: number;
  isTrial?: boolean;
  requestId?: string;
  applicationId?: string;
  supportConversationId?: string;
  /** 周期制订单快照 */
  lessonFrequency?: number;
  lessonHours?: number;
  durationWeeks?: number;
  expectedDuration?: string;
  hourlyRate?: number;
}

/** 创建托管订单（家长付款至平台托管） */
export async function createEscrowOrder(
  supabase: SupabaseClient,
  input: CreateOrderInput
) {
  return safeQuery(
    "createEscrowOrder",
    async () => {
      const feeRate = await getPlatformFeeRate(supabase);
      const { platformFee, tutorIncome } = calcOrderSplit(input.amount, feeRate);

      const { data, error } = await supabase
        .from("orders")
        .insert({
          parent_id: input.parentId,
          tutor_id: input.tutorId,
          request_id: input.requestId ?? null,
          application_id: input.applicationId ?? null,
          amount: input.amount,
          platform_fee: platformFee,
          tutor_income: tutorIncome,
          lesson_count: input.lessonCount ?? 1,
          lesson_frequency: input.lessonFrequency ?? null,
          lesson_hours: input.lessonHours ?? null,
          duration_weeks: input.durationWeeks ?? null,
          expected_duration: input.expectedDuration ?? null,
          hourly_rate: input.hourlyRate ?? null,
          is_trial: input.isTrial ?? false,
          status: "pending" as OrderStatus,
          escrow_status: "pending" as EscrowStatus,
          support_conversation_id: input.supportConversationId ?? null,
        })
        .select("id,amount,platform_fee,tutor_income,status,escrow_status")
        .single();

      if (error) return { order: null, error: error.message };
      return { order: data, error: undefined };
    },
    { order: null, error: "创建订单失败" }
  );
}

/** 完成订单并结算给学生（管理员或系统） */
export async function completeOrder(supabase: SupabaseClient, orderId: string) {
  return safeQuery(
    "completeOrder",
    async () => {
      const { error } = await supabase
        .from("orders")
        .update({
          status: "completed",
          escrow_status: "released",
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);

      if (error) return { ok: false, error: error.message };
      return { ok: true, error: undefined };
    },
    { ok: false, error: "结算失败" }
  );
}
