import type { SupabaseClient } from "@supabase/supabase-js";
import type { OrderStatus, EscrowStatus } from "@/types/platform";
import { calcOrderSplit } from "@/lib/platform/settings";
import { getTutorStarFeeSnapshot } from "@/lib/platform/tutor-star-fee";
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
  /** 需求信息费（平台保证金），试课不满意结算基数 */
  informationFeeAmount?: number;
}

/** 创建托管订单（家长付款至平台托管） */
export async function createEscrowOrder(
  supabase: SupabaseClient,
  input: CreateOrderInput
) {
  return safeQuery(
    "createEscrowOrder",
    async () => {
      const snapshot = await getTutorStarFeeSnapshot(supabase, input.tutorId);
      const { platformFee, tutorIncome } = calcOrderSplit(
        input.amount,
        snapshot.feeRate
      );

      const basePayload = {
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
          information_fee_amount: input.informationFeeAmount ?? null,
          status: "pending" as OrderStatus,
          escrow_status: "pending" as EscrowStatus,
          support_conversation_id: input.supportConversationId ?? null,
        };

      let { data, error } = await supabase
        .from("orders")
        .insert({
          ...basePayload,
          tutor_star_level: snapshot.starLevel,
          tutor_fee_rate: snapshot.feeRate,
        })
        .select("id,amount,platform_fee,tutor_income,status,escrow_status")
        .single();

      if (
        error &&
        /tutor_star_level|tutor_fee_rate|schema cache/i.test(error.message)
      ) {
        ({ data, error } = await supabase
          .from("orders")
          .insert(basePayload)
          .select("id,amount,platform_fee,tutor_income,status,escrow_status")
          .single());
      }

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
