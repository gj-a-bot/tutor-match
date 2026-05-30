import type { SupabaseClient } from "@supabase/supabase-js";
import { safeQuery } from "@/lib/supabase/safe-query";
import type { TutorProfile } from "@/types/database";

/** 家长「有效需求」：可吸引大学生浏览/投递 */
export const PARENT_ACTIVE_REQUEST_LIFECYCLES = ["open", "matching"] as const;

export interface RequestViewEngagement {
  tutorUserId: string;
  requestId: string;
  viewedAt: string;
  interested: boolean;
  applied: boolean;
  tutorProfile: TutorProfile | null;
}

export interface ParentExposureStats {
  viewCount: number;
  interestedCount: number;
  appliedCount: number;
  activeRequestCount: number;
}

/** 获取家长当前有效需求 ID */
export async function fetchActiveRequestIdsForParent(
  supabase: SupabaseClient,
  parentUserId: string
): Promise<string[]> {
  const rows = await safeQuery(
    "fetchActiveRequestIdsForParent",
    async () => {
      const { data, error } = await supabase
        .from("parent_requests")
        .select("id")
        .eq("user_id", parentUserId)
        .eq("status", "approved")
        .in("lifecycle_status", [...PARENT_ACTIVE_REQUEST_LIFECYCLES])
        .is("admin_withdrawn_at", null);
      if (error) throw error;
      return data ?? [];
    },
    [] as { id: string }[]
  );
  return rows.map((r) => r.id);
}

/** 记录大学生浏览需求（upsert） */
export async function recordRequestView(
  supabase: SupabaseClient,
  requestId: string,
  tutorUserId: string,
  opts?: { interested?: boolean; applied?: boolean }
) {
  return safeQuery(
    "recordRequestView",
    async () => {
      const now = new Date().toISOString();
      const { data: existing } = await supabase
        .from("request_views")
        .select("id,interested,applied")
        .eq("request_id", requestId)
        .eq("tutor_id", tutorUserId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("request_views")
          .update({
            viewed_at: now,
            interested: opts?.interested ?? existing.interested,
            applied: opts?.applied ?? existing.applied,
            updated_at: now,
          })
          .eq("id", existing.id);
        if (error) return { ok: false, error: error.message };
        return { ok: true, error: undefined };
      }

      const { error } = await supabase.from("request_views").insert({
        request_id: requestId,
        tutor_id: tutorUserId,
        viewed_at: now,
        interested: opts?.interested ?? false,
        applied: opts?.applied ?? false,
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true, error: undefined };
    },
    { ok: false, error: "记录浏览失败" }
  );
}

/** 客服派遣后标记推荐（大学生对该需求产生关联） */
export async function recordRequestRecommended(
  supabase: SupabaseClient,
  requestId: string,
  tutorUserId: string
) {
  return recordRequestView(supabase, requestId, tutorUserId, { interested: true });
}

/** 家长曝光统计（仅有效需求） */
export async function fetchParentExposureStats(
  supabase: SupabaseClient,
  parentUserId: string
): Promise<ParentExposureStats> {
  const requestIds = await fetchActiveRequestIdsForParent(supabase, parentUserId);
  if (requestIds.length === 0) {
    return { viewCount: 0, interestedCount: 0, appliedCount: 0, activeRequestCount: 0 };
  }

  const views = await safeQuery(
    "fetchParentExposureStats",
    async () => {
      const { data, error } = await supabase
        .from("request_views")
        .select("tutor_id,interested,applied")
        .in("request_id", requestIds);
      if (error) throw error;
      return data ?? [];
    },
    [] as { tutor_id: string; interested: boolean; applied: boolean }[]
  );

  const tutorIds = new Set(views.map((v) => v.tutor_id));
  const interestedIds = new Set(views.filter((v) => v.interested).map((v) => v.tutor_id));
  const appliedIds = new Set(views.filter((v) => v.applied).map((v) => v.tutor_id));

  return {
    viewCount: tutorIds.size,
    interestedCount: interestedIds.size,
    appliedCount: appliedIds.size,
    activeRequestCount: requestIds.length,
  };
}

export type InterestedTutorSource = "viewed" | "interested" | "applied" | "recommended";

export interface InterestedTutorRow {
  tutorUserId: string;
  tutorProfile: TutorProfile;
  sources: InterestedTutorSource[];
  latestAt: string;
  requestIds: string[];
}

/** 普通家长：仅查看对有效需求有互动的大学生 */
export async function fetchInterestedTutorsForParent(
  supabase: SupabaseClient,
  parentUserId: string
): Promise<InterestedTutorRow[]> {
  const requestIds = await fetchActiveRequestIdsForParent(supabase, parentUserId);
  if (requestIds.length === 0) return [];

  const [views, applications] = await Promise.all([
    safeQuery(
      "fetchInterestedViews",
      async () => {
        const { data, error } = await supabase
          .from("request_views")
          .select("request_id,tutor_id,viewed_at,interested,applied")
          .in("request_id", requestIds);
        if (error) throw error;
        return data ?? [];
      },
      [] as {
        request_id: string;
        tutor_id: string;
        viewed_at: string;
        interested: boolean;
        applied: boolean;
      }[]
    ),
    safeQuery(
      "fetchInterestedApplications",
      async () => {
        const { data, error } = await supabase
          .from("applications")
          .select("request_id,tutor_id,created_at,tutor_profile_id")
          .in("request_id", requestIds)
          .in("status", ["pending", "reviewing", "accepted"]);
        if (error) throw error;
        return data ?? [];
      },
      [] as {
        request_id: string;
        tutor_id: string;
        created_at: string;
        tutor_profile_id: string | null;
      }[]
    ),
  ]);

  const byTutor = new Map<
    string,
    { sources: Set<InterestedTutorSource>; latestAt: string; requestIds: Set<string> }
  >();

  const add = (
    tutorId: string,
    requestId: string,
    source: InterestedTutorSource,
    at: string
  ) => {
    const cur = byTutor.get(tutorId) ?? {
      sources: new Set<InterestedTutorSource>(),
      latestAt: at,
      requestIds: new Set<string>(),
    };
    cur.sources.add(source);
    cur.requestIds.add(requestId);
    if (at > cur.latestAt) cur.latestAt = at;
    byTutor.set(tutorId, cur);
  };

  for (const v of views) {
    add(v.tutor_id, v.request_id, "viewed", v.viewed_at);
    if (v.interested) add(v.tutor_id, v.request_id, "interested", v.viewed_at);
    if (v.applied) add(v.tutor_id, v.request_id, "applied", v.viewed_at);
  }

  for (const a of applications) {
    add(a.tutor_id, a.request_id, "applied", a.created_at);
  }

  const tutorUserIds = [...byTutor.keys()];
  if (tutorUserIds.length === 0) return [];

  const profiles = await safeQuery<TutorProfile[]>(
    "fetchInterestedTutorProfiles",
    async () => {
      const { data, error } = await supabase
        .from("tutor_profiles")
        .select(
          "id,user_id,name,school,major,grade,subjects,hourly_rate,regions,teaching_mode,tags,avatar_url,status,view_count,created_at,current_status,active_order_count,completed_order_count,max_concurrent_orders,response_speed_label,school_verified,completion_rate,avg_rating,bio"
        )
        .in("user_id", tutorUserIds)
        .eq("status", "approved")
        .is("admin_withdrawn_at", null);
      if (error) throw error;
      return (data ?? []) as TutorProfile[];
    },
    []
  );

  const profileByUser = new Map(profiles.map((p) => [p.user_id, p]));

  const rows: InterestedTutorRow[] = [];
  for (const [tutorUserId, meta] of byTutor) {
    const tutorProfile = profileByUser.get(tutorUserId);
    if (!tutorProfile) continue;
    rows.push({
      tutorUserId,
      tutorProfile,
      sources: [...meta.sources],
      latestAt: meta.latestAt,
      requestIds: [...meta.requestIds],
    });
  }

  rows.sort((a, b) => (a.latestAt < b.latestAt ? 1 : -1));
  return rows;
}
