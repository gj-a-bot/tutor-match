import type { SupabaseClient } from "@supabase/supabase-js";
import { safeQuery } from "@/lib/supabase/safe-query";
import {
  calcInformationFeeFromTotal,
  calcTrialExitFeeSplit,
  type TrialUnsatisfiedOutcome,
} from "@/lib/platform/information-fee-policy";
import { isVipParent } from "@/lib/platform/membership";
import { adjustTutorActiveOrders } from "@/lib/platform/tutor-status";
import type { Profile } from "@/types/database";

export interface TrialUnsatisfiedSettlementResult {
  ok: boolean;
  error?: string;
  outcome?: TrialUnsatisfiedOutcome;
  platformRetention?: number;
  parentRefund?: number;
  replacementBonusGranted?: boolean;
  proactiveContactFrozen?: boolean;
}

async function resolveInformationFee(
  supabase: SupabaseClient,
  order: {
    request_id: string | null;
    amount: number | null;
    information_fee_amount: number | null;
  }
): Promise<number> {
  let informationFee = Number(order.information_fee_amount ?? 0);

  if (informationFee <= 0 && order.request_id) {
    const { data: req } = await supabase
      .from("parent_requests")
      .select("platform_service_fee,estimated_total_price")
      .eq("id", order.request_id)
      .maybeSingle();

    informationFee =
      Number(req?.platform_service_fee ?? 0) ||
      calcInformationFeeFromTotal(Number(req?.estimated_total_price ?? 0));
  }

  if (informationFee <= 0) {
    informationFee = calcInformationFeeFromTotal(Number(order.amount ?? 0));
  }

  return informationFee;
}

/** 试课不满意：换人（信息费全留平台 + 赠 1 次免费联系）或退出（50/50 + 普通家长冻结主动联系人） */
export async function settleTrialUnsatisfiedOrder(
  supabase: SupabaseClient,
  orderId: string,
  adminId: string,
  outcome: TrialUnsatisfiedOutcome,
  adminNote?: string
): Promise<TrialUnsatisfiedSettlementResult> {
  return safeQuery(
    "settleTrialUnsatisfiedOrder",
    async () => {
      if (outcome !== "replace" && outcome !== "exit") {
        return { ok: false, error: "请选择处理方式：换人或退出" };
      }

      const { data: order, error: fetchErr } = await supabase
        .from("orders")
        .select(
          "id,parent_id,tutor_id,request_id,application_id,status,escrow_status,amount,information_fee_amount,trial_unsatisfied_settled_at,admin_withdrawn_at"
        )
        .eq("id", orderId)
        .single();

      if (fetchErr || !order) {
        return { ok: false, error: fetchErr?.message ?? "订单不存在" };
      }

      if (order.trial_unsatisfied_settled_at) {
        return { ok: false, error: "该订单已办理试课不满意结算" };
      }

      if (order.admin_withdrawn_at) {
        return { ok: false, error: "该订单已撤单" };
      }

      if (order.status === "completed") {
        return { ok: false, error: "订单已完成，无法按试课不满意结算" };
      }

      if (order.escrow_status !== "held" && order.escrow_status !== "pending") {
        return {
          ok: false,
          error: "仅托管中或未放款的订单可办理试课不满意结算",
        };
      }

      const informationFee = await resolveInformationFee(supabase, order);
      if (informationFee <= 0) {
        return { ok: false, error: "无法计算信息费，请核对需求费用" };
      }

      const now = new Date().toISOString();
      const wasInProgress = order.status === "in_progress";

      let platformRetention = 0;
      let parentRefund = 0;
      let orderNote = adminNote?.trim() ?? "";

      if (outcome === "replace") {
        platformRetention = informationFee;
        parentRefund = 0;
        orderNote = [
          orderNote,
          "试课不满意·换人：信息费不退还家长，赠送 1 次免费主动联系",
        ]
          .filter(Boolean)
          .join("\n");
      } else {
        const split = calcTrialExitFeeSplit(informationFee);
        platformRetention = split.platformRetention;
        parentRefund = split.parentRefund;
        orderNote = [
          orderNote,
          "试课不满意·退出：信息费 50% 平台补偿、50% 退还家长",
        ]
          .filter(Boolean)
          .join("\n");
      }

      const { error: orderErr } = await supabase
        .from("orders")
        .update({
          status: "cancelled",
          escrow_status: "refunded",
          information_fee_amount: informationFee,
          trial_unsatisfied_settled_at: now,
          trial_outcome: outcome,
          trial_platform_retention: platformRetention,
          trial_parent_refund: parentRefund,
          admin_note: orderNote,
          updated_at: now,
        })
        .eq("id", orderId);

      if (orderErr) {
        return { ok: false, error: orderErr.message };
      }

      if (platformRetention > 0) {
        await supabase.from("platform_revenue").insert({
          amount: platformRetention,
          source:
            outcome === "replace"
              ? "trial_replace_info_fee"
              : "trial_exit_info_fee",
          description: `试课不满意·${outcome === "replace" ? "换人" : "退出"} · 订单 ${orderId}`,
        });
      }

      if (wasInProgress && order.tutor_id) {
        await adjustTutorActiveOrders(supabase, order.tutor_id, -1);
      }

      if (order.request_id) {
        await supabase
          .from("parent_requests")
          .update({
            lifecycle_status: "matching",
            assigned_tutor_user_id: null,
            assigned_application_id: null,
            assigned_at: null,
            closed_at: null,
            updated_at: now,
          })
          .eq("id", order.request_id);

        if (order.application_id) {
          await supabase
            .from("applications")
            .update({ status: "rejected", updated_at: now })
            .eq("id", order.application_id);
        }
      }

      const { data: parentProfile } = await supabase
        .from("profiles")
        .select(
          "trial_lesson_used,replacement_count,replacement_contact_bonus,proactive_contact_frozen,parent_membership,vip_expires_at,is_banned,ban_until,role"
        )
        .eq("id", order.parent_id)
        .maybeSingle();

      const profilePatch: Record<string, unknown> = {
        trial_lesson_used: true,
        replacement_count: (parentProfile?.replacement_count ?? 0) + 1,
        updated_at: now,
      };

      let replacementBonusGranted = false;
      let proactiveContactFrozen = false;

      if (outcome === "replace") {
        replacementBonusGranted = true;
        profilePatch.replacement_contact_bonus =
          (parentProfile?.replacement_contact_bonus ?? 0) + 1;
        profilePatch.proactive_contact_frozen = false;
      } else {
        const parent = parentProfile as Profile | null;
        if (parent && !isVipParent(parent)) {
          proactiveContactFrozen = true;
          profilePatch.proactive_contact_frozen = true;
          profilePatch.parent_contact_quota = 0;
        }
      }

      await supabase
        .from("profiles")
        .update(profilePatch)
        .eq("id", order.parent_id);

      await supabase.from("admin_logs").insert({
        admin_id: adminId,
        action: "trial_unsatisfied_settle",
        target_type: "orders",
        target_id: orderId,
        details: {
          outcome,
          informationFee,
          platformRetention,
          parentRefund,
          replacementBonusGranted,
          proactiveContactFrozen,
          note: adminNote ?? null,
        },
      });

      return {
        ok: true,
        outcome,
        platformRetention,
        parentRefund,
        replacementBonusGranted,
        proactiveContactFrozen,
      };
    },
    { ok: false, error: "试课不满意结算失败" }
  );
}
