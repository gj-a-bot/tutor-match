import type { SupabaseClient } from "@supabase/supabase-js";
import { safeQuery } from "@/lib/supabase/safe-query";
import { adjustTutorActiveOrders } from "@/lib/platform/tutor-status";

/** 订单确认收款后 → 需求进入上课中 */
export async function markRequestInProgress(
  supabase: SupabaseClient,
  requestId: string,
  orderId: string
) {
  return safeQuery(
    "markRequestInProgress",
    async () => {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("parent_requests")
        .update({
          lifecycle_status: "in_progress",
          updated_at: now,
        })
        .eq("id", requestId)
        .in("lifecycle_status", ["assigned", "matching"]);

      if (error) return { ok: false, error: error.message };

      await supabase
        .from("orders")
        .update({
          status: "in_progress",
          started_at: now,
          updated_at: now,
        })
        .eq("id", orderId);

      return { ok: true, error: undefined };
    },
    { ok: false, error: "更新需求状态失败" }
  );
}

/** 订单完成 → 需求完成 + 大学生信誉 */
export async function completeOrderLifecycle(
  supabase: SupabaseClient,
  orderId: string
) {
  return safeQuery(
    "completeOrderLifecycle",
    async () => {
      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .select("id,parent_id,tutor_id,request_id,status")
        .eq("id", orderId)
        .single();

      if (orderErr || !order) {
        return { ok: false, error: orderErr?.message ?? "订单不存在" };
      }

      const now = new Date().toISOString();

      await supabase
        .from("orders")
        .update({
          status: "completed",
          escrow_status: "released",
          completed_at: now,
          updated_at: now,
        })
        .eq("id", orderId);

      if (order.request_id) {
        await supabase
          .from("parent_requests")
          .update({
            lifecycle_status: "completed",
            closed_at: now,
            updated_at: now,
          })
          .eq("id", order.request_id);
      }

      await adjustTutorActiveOrders(supabase, order.tutor_id, -1);

      const { data: tutor } = await supabase
        .from("tutor_profiles")
        .select("completed_order_count,order_count,no_show_count")
        .eq("user_id", order.tutor_id)
        .maybeSingle();

      if (tutor) {
        const completed = tutor.completed_order_count ?? 0;
        const total = completed + (tutor.no_show_count ?? 0);
        const rate = total > 0 ? Math.round((completed / total) * 10000) / 100 : 100;

        await supabase
          .from("tutor_profiles")
          .update({
            completion_rate: rate,
            updated_at: now,
          })
          .eq("user_id", order.tutor_id);
      }

      await supabase.rpc("sync_tutor_current_status", {
        p_tutor_user_id: order.tutor_id,
      });

      return { ok: true, error: undefined };
    },
    { ok: false, error: "完成订单失败" }
  );
}
