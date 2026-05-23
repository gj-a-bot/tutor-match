import type { SupabaseClient } from "@supabase/supabase-js";
import { getTutorApplicationDisplay } from "@/lib/platform/application-status";
import type { ApplicationStatus } from "@/types/platform";

export type TutorApplicationRow = {
  id: string;
  request_id: string;
  status: ApplicationStatus;
  parent_viewed_at: string | null;
  created_at: string;
};

function isMissingParentViewedColumn(error: { message?: string; code?: string } | null) {
  const msg = (error?.message ?? "").toLowerCase();
  return (
    error?.code === "42703" ||
    msg.includes("parent_viewed_at") ||
    msg.includes("column") && msg.includes("does not exist")
  );
}

/** 拉取大学生投递记录（兼容未执行 012 迁移的环境） */
export async function fetchTutorApplicationRows(
  supabase: SupabaseClient,
  tutorId: string,
  options?: { requestIds?: string[]; limit?: number }
): Promise<{ rows: TutorApplicationRow[]; error?: string }> {
  const limit = options?.limit ?? 100;

  let query = supabase
    .from("applications")
    .select("id,request_id,status,parent_viewed_at,created_at")
    .eq("tutor_id", tutorId)
    .order("created_at", { ascending: false });

  if (options?.requestIds?.length) {
    query = query.in("request_id", options.requestIds);
  }

  let { data, error } = await query.limit(limit);

  if (error && isMissingParentViewedColumn(error)) {
    let fallbackQuery = supabase
      .from("applications")
      .select("id,request_id,status,created_at")
      .eq("tutor_id", tutorId)
      .order("created_at", { ascending: false });

    if (options?.requestIds?.length) {
      fallbackQuery = fallbackQuery.in("request_id", options.requestIds);
    }

    const fallback = await fallbackQuery.limit(limit);
    if (fallback.error) {
      return { rows: [], error: fallback.error.message };
    }
    data = (fallback.data ?? []).map((r) => ({
      ...r,
      parent_viewed_at: null,
    }));
    error = null;
  }

  if (error) {
    return { rows: [], error: error.message };
  }

  return { rows: (data ?? []) as TutorApplicationRow[] };
}

export async function fetchParentRequestsByIds(
  supabase: SupabaseClient,
  requestIds: string[]
) {
  if (requestIds.length === 0) return new Map<string, { id: string; subject: string; grade: string; region: string }>();

  const { data, error } = await supabase
    .from("parent_requests")
    .select("id,subject,grade,region")
    .in("id", requestIds);

  if (error) {
    console.warn("fetchParentRequestsByIds:", error.message);
    return new Map();
  }

  return new Map(
    (data ?? []).map((r) => [
      r.id as string,
      r as { id: string; subject: string; grade: string; region: string },
    ])
  );
}

export function mapTutorApplicationItems(
  rows: TutorApplicationRow[],
  requestMap: Map<string, { id: string; subject: string; grade: string; region: string }>
) {
  return rows.map((row) => {
    const status = row.status;
    const parentViewedAt = row.parent_viewed_at ?? null;
    const display = getTutorApplicationDisplay(status, parentViewedAt);
    return {
      id: row.id,
      requestId: row.request_id,
      status,
      parentViewedAt,
      label: display.label,
      tone: display.tone,
      createdAt: row.created_at,
      request: requestMap.get(row.request_id) ?? null,
    };
  });
}
