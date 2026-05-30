import type { SupabaseClient } from "@supabase/supabase-js";
import { safeQuery } from "@/lib/supabase/safe-query";
import { adjustTutorActiveOrders } from "@/lib/platform/tutor-status";

const ACTIVE_REQUEST_LIFECYCLES = ["assigned", "in_progress"] as const;
const CANCELLABLE_ORDER_STATUSES = ["pending", "in_progress"] as const;

export interface AdminWithdrawInput {
  adminId: string;
  note?: string;
}

/** 管理员撤单：下架需求，关闭投递，回滚进行中学长接单数，取消关联订单 */
export async function adminWithdrawParentRequest(
  supabase: SupabaseClient,
  requestId: string,
  input: AdminWithdrawInput
) {
  return safeQuery(
    "adminWithdrawParentRequest",
    async () => {
      const { data: req, error: fetchErr } = await supabase
        .from("parent_requests")
        .select(
          "id,user_id,status,lifecycle_status,assigned_tutor_user_id,admin_withdrawn_at"
        )
        .eq("id", requestId)
        .single();

      if (fetchErr || !req) {
        return { ok: false, error: fetchErr?.message ?? "需求不存在" };
      }

      if (req.admin_withdrawn_at) {
        return { ok: false, error: "该需求已撤单下架" };
      }

      const now = new Date().toISOString();
      const wasActive =
        req.assigned_tutor_user_id &&
        ACTIVE_REQUEST_LIFECYCLES.includes(
          req.lifecycle_status as (typeof ACTIVE_REQUEST_LIFECYCLES)[number]
        );

      const { error: updErr } = await supabase
        .from("parent_requests")
        .update({
          lifecycle_status: "cancelled",
          closed_at: now,
          admin_withdrawn_at: now,
          admin_withdrawn_by: input.adminId,
          admin_withdraw_note: input.note?.trim() || null,
          updated_at: now,
        })
        .eq("id", requestId)
        .is("admin_withdrawn_at", null);

      if (updErr) {
        return { ok: false, error: updErr.message };
      }

      await supabase
        .from("applications")
        .update({ status: "rejected", updated_at: now })
        .eq("request_id", requestId)
        .in("status", ["pending", "reviewing"]);

      if (wasActive && req.assigned_tutor_user_id) {
        await adjustTutorActiveOrders(supabase, req.assigned_tutor_user_id, -1);
      }

      const { data: linkedOrders } = await supabase
        .from("orders")
        .select("id,status")
        .eq("request_id", requestId)
        .is("admin_withdrawn_at", null)
        .in("status", [...CANCELLABLE_ORDER_STATUSES]);

      for (const order of linkedOrders ?? []) {
        await adminWithdrawOrder(supabase, order.id, {
          adminId: input.adminId,
          note: input.note,
          skipRequest: true,
          skipTutorAdjust: true,
        });
      }

      await supabase.from("admin_logs").insert({
        admin_id: input.adminId,
        action: "withdraw_request",
        target_type: "parent_requests",
        target_id: requestId,
        details: { note: input.note ?? null },
      });

      return { ok: true, error: undefined };
    },
    { ok: false, error: "撤单失败" }
  );
}

/** 管理员撤销托管订单（可选同步已处理的需求撤单逻辑） */
export async function adminWithdrawOrder(
  supabase: SupabaseClient,
  orderId: string,
  input: AdminWithdrawInput & { skipRequest?: boolean; skipTutorAdjust?: boolean }
) {
  return safeQuery(
    "adminWithdrawOrder",
    async () => {
      const { data: order, error: fetchErr } = await supabase
        .from("orders")
        .select("id,request_id,tutor_id,status,admin_withdrawn_at")
        .eq("id", orderId)
        .single();

      if (fetchErr || !order) {
        return { ok: false, error: fetchErr?.message ?? "订单不存在" };
      }

      if (order.admin_withdrawn_at) {
        return { ok: false, error: "该订单已撤单" };
      }

      const now = new Date().toISOString();
      const wasInProgress = order.status === "in_progress";

      const { error: updErr } = await supabase
        .from("orders")
        .update({
          status: "cancelled",
          escrow_status: "refunded",
          admin_withdrawn_at: now,
          admin_withdrawn_by: input.adminId,
          admin_withdraw_note: input.note?.trim() || null,
          updated_at: now,
        })
        .eq("id", orderId)
        .is("admin_withdrawn_at", null);

      if (updErr) {
        return { ok: false, error: updErr.message };
      }

      if (!input.skipTutorAdjust && wasInProgress && order.tutor_id) {
        await adjustTutorActiveOrders(supabase, order.tutor_id, -1);
      }

      if (!input.skipRequest && order.request_id) {
        const { data: req } = await supabase
          .from("parent_requests")
          .select("admin_withdrawn_at")
          .eq("id", order.request_id)
          .maybeSingle();

        if (req && !req.admin_withdrawn_at) {
          await adminWithdrawParentRequest(supabase, order.request_id, input);
        }
      }

      await supabase.from("admin_logs").insert({
        admin_id: input.adminId,
        action: "withdraw_order",
        target_type: "orders",
        target_id: orderId,
        details: { note: input.note ?? null },
      });

      return { ok: true, error: undefined };
    },
    { ok: false, error: "撤销订单失败" }
  );
}

export function isRequestAdminWithdrawn(
  req: { admin_withdrawn_at?: string | null } | null | undefined
) {
  return Boolean(req?.admin_withdrawn_at);
}

/** 管理员已下架学长（不在首页/找学长展示） */
export async function adminWithdrawTutor(
  supabase: SupabaseClient,
  tutorProfileId: string,
  input: AdminWithdrawInput
) {
  return safeQuery(
    "adminWithdrawTutor",
    async () => {
      const { data: tutor, error: fetchErr } = await supabase
        .from("tutor_profiles")
        .select("id,user_id,status,admin_withdrawn_at,active_order_count")
        .eq("id", tutorProfileId)
        .single();

      if (fetchErr || !tutor) {
        return { ok: false, error: fetchErr?.message ?? "学长资料不存在" };
      }

      if (tutor.status !== "approved") {
        return { ok: false, error: "仅可下架已审核通过并公开展示的学长" };
      }

      if (tutor.admin_withdrawn_at) {
        return { ok: false, error: "该学长已下架" };
      }

      const now = new Date().toISOString();

      const { error: updErr } = await supabase
        .from("tutor_profiles")
        .update({
          admin_withdrawn_at: now,
          admin_withdrawn_by: input.adminId,
          admin_withdraw_note: input.note?.trim() || null,
          current_status: "offline",
          updated_at: now,
        })
        .eq("id", tutorProfileId)
        .is("admin_withdrawn_at", null);

      if (updErr) {
        return { ok: false, error: updErr.message };
      }

      await supabase
        .from("applications")
        .update({ status: "rejected", updated_at: now })
        .eq("tutor_profile_id", tutorProfileId)
        .in("status", ["pending", "reviewing"]);

      await supabase.from("admin_logs").insert({
        admin_id: input.adminId,
        action: "withdraw_tutor",
        target_type: "tutor_profiles",
        target_id: tutorProfileId,
        details: {
          note: input.note ?? null,
          tutor_user_id: tutor.user_id,
        },
      });

      return { ok: true, error: undefined };
    },
    { ok: false, error: "下架失败" }
  );
}

export function isTutorAdminWithdrawn(
  tutor: { admin_withdrawn_at?: string | null } | null | undefined
) {
  return Boolean(tutor?.admin_withdrawn_at);
}
