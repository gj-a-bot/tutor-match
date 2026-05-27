import type { SupabaseClient } from "@supabase/supabase-js";
import { safeQuery } from "@/lib/supabase/safe-query";

export interface SubmitApplicationInput {
  requestId: string;
  tutorId: string;
  tutorProfileId: string;
  parentId: string;
  coverMessage?: string;
}

/** 学生向家长需求投递简历 */
export async function submitApplication(
  supabase: SupabaseClient,
  input: SubmitApplicationInput
) {
  return safeQuery(
    "submitApplication",
    async () => {
      const { data, error } = await supabase
        .from("applications")
        .insert({
          request_id: input.requestId,
          tutor_id: input.tutorId,
          tutor_profile_id: input.tutorProfileId,
          parent_id: input.parentId,
          cover_message: input.coverMessage?.trim() || null,
          status: "pending",
        })
        .select("id")
        .single();

      if (error) {
        if (error.code === "23505") {
          return { id: null, error: "您已投递过该需求" };
        }
        return { id: null, error: error.message };
      }
      return { id: data.id as string, error: undefined };
    },
    { id: null, error: "投递失败，请稍后重试" }
  );
}

/** 家长查看某需求的投递列表（free 仅看自己需求下的投递） */
export async function fetchApplicationsForRequest(
  supabase: SupabaseClient,
  requestId: string,
  parentId: string
) {
  return safeQuery(
    "fetchApplicationsForRequest",
    async () => {
      const { data, error } = await supabase
        .from("applications")
        .select(
          "id,request_id,tutor_id,tutor_profile_id,parent_id,cover_message,status,created_at,tutor_profiles(id,name,school,major,grade,subjects,hourly_rate,tags,bio,experience,available_times,teaching_mode,regions,certificate_urls,reputation_score,order_count,completion_rate,status)"
        )
        .eq("request_id", requestId)
        .eq("parent_id", parentId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data ?? [];
    },
    []
  );
}

/** 家长打开申请列表时标记已查看 */
function isMissingParentViewedColumn(error: { message?: string; code?: string } | null) {
  const msg = (error?.message ?? "").toLowerCase();
  return (
    error?.code === "42703" ||
    msg.includes("parent_viewed_at") ||
    (msg.includes("column") && msg.includes("does not exist"))
  );
}

export async function markApplicationsViewedByParent(
  supabase: SupabaseClient,
  requestId: string,
  parentId: string
) {
  return safeQuery<{ ok: true } | { ok: false }>(
    "markApplicationsViewedByParent",
    async () => {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("applications")
        .update({ parent_viewed_at: now, updated_at: now })
        .eq("request_id", requestId)
        .eq("parent_id", parentId)
        .in("status", ["pending", "reviewing"])
        .is("parent_viewed_at", null);

      if (error && !isMissingParentViewedColumn(error)) throw error;
      return { ok: true as const };
    },
    { ok: false as const }
  );
}

/** 家长接收或拒绝投递 */
export async function reviewApplication(
  supabase: SupabaseClient,
  applicationId: string,
  parentId: string,
  action: "accepted" | "rejected"
) {
  return safeQuery(
    "reviewApplication",
    async () => {
      const now = new Date().toISOString();
      let { data, error } = await supabase
        .from("applications")
        .update({
          status: action,
          updated_at: now,
          parent_viewed_at: now,
        })
        .eq("id", applicationId)
        .eq("parent_id", parentId)
        .in("status", ["pending", "reviewing"])
        .select("id,status")
        .single();

      if (error && isMissingParentViewedColumn(error)) {
        const retry = await supabase
          .from("applications")
          .update({ status: action, updated_at: now })
          .eq("id", applicationId)
          .eq("parent_id", parentId)
          .in("status", ["pending", "reviewing"])
          .select("id,status")
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        return { ok: false, error: error.message };
      }
      if (!data) {
        return { ok: false, error: "投递不存在或已处理" };
      }
      return { ok: true, status: data.status as string, error: undefined };
    },
    { ok: false, error: "操作失败" }
  );
}
