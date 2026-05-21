import type { SupabaseClient } from "@supabase/supabase-js";
import type { TutorCurrentStatus } from "@/types/platform";
import type { TutorProfile } from "@/types/database";
import { safeQuery } from "@/lib/supabase/safe-query";

export const TUTOR_STATUS_UI: Record<
  TutorCurrentStatus,
  { label: string; dot: string; description: string }
> = {
  available: { label: "可预约", dot: "🟢", description: "可预约" },
  assigned: { label: "已派遣", dot: "🟡", description: "已派遣" },
  busy: { label: "当前忙碌", dot: "🔴", description: "当前忙碌" },
  offline: { label: "暂不接单", dot: "⚪", description: "暂不接单" },
};

export function canTutorAcceptMoreOrders(tutor: {
  active_order_count?: number | null;
  max_concurrent_orders?: number | null;
  current_status?: string | null;
  is_suspended?: boolean | null;
}) {
  if (tutor.is_suspended) return false;
  if (tutor.current_status === "offline" || tutor.current_status === "busy") {
    return false;
  }
  const active = tutor.active_order_count ?? 0;
  const max = tutor.max_concurrent_orders ?? 3;
  return active < max;
}

export function isContactDisabledForTutor(tutor: Pick<
  TutorProfile,
  "current_status" | "active_order_count" | "max_concurrent_orders" | "is_suspended"
>) {
  return !canTutorAcceptMoreOrders(tutor);
}

export async function syncTutorCurrentStatus(
  supabase: SupabaseClient,
  tutorUserId: string
) {
  return safeQuery(
    "syncTutorCurrentStatus",
    async () => {
      const { error } = await supabase.rpc("sync_tutor_current_status", {
        p_tutor_user_id: tutorUserId,
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true, error: undefined };
    },
    { ok: false, error: "同步状态失败" }
  );
}

export async function adjustTutorActiveOrders(
  supabase: SupabaseClient,
  tutorUserId: string,
  delta: number
) {
  return safeQuery(
    "adjustTutorActiveOrders",
    async () => {
      const { data: row, error: fetchErr } = await supabase
        .from("tutor_profiles")
        .select("active_order_count,completed_order_count")
        .eq("user_id", tutorUserId)
        .single();

      if (fetchErr || !row) {
        return { ok: false, error: fetchErr?.message ?? "学习伙伴不存在" };
      }

      const nextActive = Math.max(0, (row.active_order_count ?? 0) + delta);
      const patch: Record<string, unknown> = {
        active_order_count: nextActive,
        updated_at: new Date().toISOString(),
      };

      if (delta < 0) {
        const completed = (row.completed_order_count ?? 0) + Math.abs(delta);
        patch.completed_order_count = completed;
        patch.order_count = completed;
      }

      const { error: updErr } = await supabase
        .from("tutor_profiles")
        .update(patch)
        .eq("user_id", tutorUserId);

      if (updErr) return { ok: false, error: updErr.message };

      await syncTutorCurrentStatus(supabase, tutorUserId);
      return { ok: true, error: undefined };
    },
    { ok: false, error: "更新接单数失败" }
  );
}
