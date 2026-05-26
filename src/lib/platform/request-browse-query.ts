import type { SupabaseClient } from "@supabase/supabase-js";
import type { RequestLifecycleStatus } from "@/types/platform";
import {
  getLifecycleStatusesForFilter,
  REQUEST_BROWSE_SELECT,
  sortRequestsForBrowse,
} from "@/lib/platform/request-lifecycle";
import type { ParentRequest } from "@/types/database";

export interface RequestBrowseFilters {
  q?: string;
  subject?: string;
  grade?: string;
  region?: string;
  mode?: string;
  lifecycle?: string;
}

export function applyRequestBrowseFilters(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: any,
  filters: RequestBrowseFilters
) {
  let q = query
    .select(REQUEST_BROWSE_SELECT, { count: "exact" })
    .eq("status", "approved")
    .is("admin_withdrawn_at", null);

  const statuses = getLifecycleStatusesForFilter(filters.lifecycle);
  if (statuses.length === 1) {
    q = q.eq("lifecycle_status", statuses[0]);
  } else if (statuses.length > 1) {
    q = q.in("lifecycle_status", statuses);
  }

  if (filters.q) {
    q = q.or(
      `subject.ilike.%${filters.q}%,description.ilike.%${filters.q}%,grade.ilike.%${filters.q}%`
    );
  }
  if (filters.subject && filters.subject !== "all") {
    q = q.eq("subject", filters.subject);
  }
  if (filters.grade && filters.grade !== "all") {
    q = q.eq("grade", filters.grade);
  }
  if (filters.region && filters.region !== "all") {
    q = q.eq("region", filters.region);
  }
  if (filters.mode && filters.mode !== "all") {
    q = q.eq("teaching_mode", filters.mode);
  }

  return q
    .order("featured_priority", { ascending: false })
    .order("created_at", { ascending: false });
}

export async function fetchBrowseRequests(
  supabase: SupabaseClient,
  filters: RequestBrowseFilters,
  from: number,
  to: number
) {
  const query = applyRequestBrowseFilters(
    supabase.from("parent_requests"),
    filters
  );
  const { data, count, error } = await query.range(from, to);
  if (error) throw error;

  const rows = (data ?? []) as ParentRequest[];
  const sorted =
    !filters.lifecycle || filters.lifecycle === "all"
      ? sortRequestsForBrowse(rows)
      : rows;

  return { requests: sorted, count: count ?? 0 };
}

export type { RequestLifecycleStatus };
