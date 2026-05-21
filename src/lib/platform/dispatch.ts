import type { SupabaseClient } from "@supabase/supabase-js";
import { safeQuery } from "@/lib/supabase/safe-query";
import {
  canContactForRequest,
  isRequestOpenForApplications,
} from "@/lib/platform/request-lifecycle";
import { recordRequestRecommended } from "@/lib/platform/request-views";
import { adjustTutorActiveOrders, canTutorAcceptMoreOrders } from "@/lib/platform/tutor-status";

export interface DispatchTutorInput {
  requestId: string;
  tutorUserId: string;
  applicationId?: string | null;
  adminId: string;
  conversationId?: string | null;
}

/**
 * 客服派遣：同一需求仅能派遣一次；同步关闭投递与重复撮合。
 */
export async function dispatchTutorToRequest(
  supabase: SupabaseClient,
  input: DispatchTutorInput
) {
  return safeQuery(
    "dispatchTutorToRequest",
    async () => {
      const { data: req, error: reqErr } = await supabase
        .from("parent_requests")
        .select(
          "id,user_id,status,lifecycle_status,assigned_tutor_user_id,assigned_application_id"
        )
        .eq("id", input.requestId)
        .single();

      if (reqErr || !req) {
        return { ok: false, error: reqErr?.message ?? "需求不存在" };
      }

      if (req.status !== "approved") {
        return { ok: false, error: "需求未通过审核" };
      }

      if (req.assigned_tutor_user_id) {
        return { ok: false, error: "该需求已派遣学习伙伴，不可重复派遣" };
      }

      if (
        !isRequestOpenForApplications(req.lifecycle_status) &&
        req.lifecycle_status !== "matching"
      ) {
        return { ok: false, error: "需求当前状态不可派遣" };
      }

      const { data: tutor, error: tutorErr } = await supabase
        .from("tutor_profiles")
        .select(
          "id,user_id,name,active_order_count,max_concurrent_orders,current_status,is_suspended,status"
        )
        .eq("user_id", input.tutorUserId)
        .single();

      if (tutorErr || !tutor) {
        return { ok: false, error: "学习伙伴不存在" };
      }

      if (tutor.status !== "approved") {
        return { ok: false, error: "学习伙伴未通过审核" };
      }

      if (!canTutorAcceptMoreOrders(tutor)) {
        return { ok: false, error: "该学习伙伴当前忙碌，已达最大接单数" };
      }

      const now = new Date().toISOString();

      const { error: assignErr } = await supabase
        .from("parent_requests")
        .update({
          lifecycle_status: "assigned",
          assigned_tutor_user_id: input.tutorUserId,
          assigned_application_id: input.applicationId ?? null,
          assigned_at: now,
          closed_at: now,
          updated_at: now,
        })
        .eq("id", input.requestId)
        .is("assigned_tutor_user_id", null);

      if (assignErr) {
        return { ok: false, error: assignErr.message };
      }

      await supabase
        .from("applications")
        .update({ status: "rejected", updated_at: now })
        .eq("request_id", input.requestId)
        .in("status", ["pending", "reviewing"])
        .neq("tutor_id", input.tutorUserId);

      if (input.applicationId) {
        await supabase
          .from("applications")
          .update({ status: "accepted", updated_at: now })
          .eq("id", input.applicationId)
          .eq("request_id", input.requestId);
      } else {
        await supabase
          .from("applications")
          .update({ status: "accepted", updated_at: now })
          .eq("request_id", input.requestId)
          .eq("tutor_id", input.tutorUserId)
          .in("status", ["pending", "reviewing"]);
      }

      await recordRequestRecommended(supabase, input.requestId, input.tutorUserId);

      const activeRes = await adjustTutorActiveOrders(supabase, input.tutorUserId, 1);
      if (!activeRes.ok) {
        return { ok: false, error: activeRes.error };
      }

      if (input.conversationId) {
        await supabase
          .from("support_conversations")
          .update({
            matched_tutor_id: input.tutorUserId,
            status: "assigned",
            updated_at: now,
          })
          .eq("id", input.conversationId);
      }

      return { ok: true, error: undefined };
    },
    { ok: false, error: "派遣失败" }
  );
}

/** 客服开始处理需求 → matching */
export async function setRequestMatching(
  supabase: SupabaseClient,
  requestId: string
) {
  return safeQuery(
    "setRequestMatching",
    async () => {
      const { data: req } = await supabase
        .from("parent_requests")
        .select("lifecycle_status,status")
        .eq("id", requestId)
        .single();

      if (!req || req.status !== "approved") {
        return { ok: false, error: "需求不可用" };
      }

      if (req.lifecycle_status !== "open") {
        return { ok: true, error: undefined };
      }

      const { error } = await supabase
        .from("parent_requests")
        .update({
          lifecycle_status: "matching",
          matching_started_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", requestId)
        .eq("lifecycle_status", "open");

      if (error) return { ok: false, error: error.message };
      return { ok: true, error: undefined };
    },
    { ok: false, error: "更新需求状态失败" }
  );
}

export async function assertRequestAllowsContact(
  supabase: SupabaseClient,
  requestId: string
) {
  const { data: req } = await supabase
    .from("parent_requests")
    .select("lifecycle_status,assigned_tutor_user_id,status")
    .eq("id", requestId)
    .single();

  if (!req || req.status !== "approved") {
    return { ok: false, error: "需求不存在或未通过审核" };
  }

  if (req.assigned_tutor_user_id) {
    return { ok: false, error: "该需求已匹配老师，无法发起新的联系" };
  }

  if (!canContactForRequest(req.lifecycle_status)) {
    return { ok: false, error: "该需求当前不可联系撮合" };
  }

  return { ok: true, error: undefined };
}
