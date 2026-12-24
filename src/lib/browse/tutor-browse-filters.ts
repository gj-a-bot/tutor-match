import type { ReadonlyURLSearchParams } from "next/navigation";

export interface TutorBrowseFilters {
  q?: string;
  subject?: string;
  city?: string;
  mode?: string;
  minRate?: string;
  maxRate?: string;
  tag?: string;
}

export function tutorFiltersFromSearchParams(
  sp: URLSearchParams | ReadonlyURLSearchParams | Record<string, string | undefined>
): TutorBrowseFilters {
  const get = (k: string) => {
    if (sp instanceof URLSearchParams || "get" in sp) {
      return (sp as URLSearchParams).get(k) || undefined;
    }
    return (sp as Record<string, string | undefined>)[k];
  };
  return {
    q: get("q"),
    subject: get("subject"),
    city: get("city"),
    mode: get("mode"),
    minRate: get("minRate"),
    maxRate: get("maxRate"),
    tag: get("tag"),
  };
}

export function tutorFiltersKey(filters: TutorBrowseFilters): string {
  return JSON.stringify(filters);
}

export function tutorFiltersToSearchParams(
  filters: TutorBrowseFilters,
  page?: number
): URLSearchParams {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v) params.set(k, v);
  });
  if (page) params.set("page", String(page));
  return params;
}

export function applyTutorBrowseFilters(query: any, filters: TutorBrowseFilters) {
  // 视图 tutor_public_profiles 已在定义内固化「approved 且未被下架」（见 043），
  // 且不暴露 admin_withdrawn_at 列，因此这里不再重复该过滤条件。
  let q = query.eq("status", "approved");

  if (filters.q) {
    q = q.or(
      `name.ilike.%${filters.q}%,school.ilike.%${filters.q}%,bio.ilike.%${filters.q}%`
    );
  }
  if (filters.subject && filters.subject !== "all") {
    q = q.contains("subjects", [filters.subject]);
  }
  if (filters.city && filters.city !== "all") {
    q = q.contains("regions", [filters.city]);
  }
  if (filters.mode && filters.mode !== "all") {
    q = q.eq("teaching_mode", filters.mode);
  }
  if (filters.minRate) {
    q = q.gte("hourly_rate", parseInt(filters.minRate, 10));
  }
  if (filters.maxRate) {
    q = q.lte("hourly_rate", parseInt(filters.maxRate, 10));
  }
  if (filters.tag && filters.tag !== "all") {
    q = q.contains("tags", [filters.tag]);
  }

  return q
    .order("avg_rating", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
}

export const TUTOR_BROWSE_SELECT =
  "id,user_id,name,school,major,subjects,hourly_rate,regions,teaching_mode,tags,avatar_url,status,view_count,created_at,current_status,active_order_count,completed_order_count,max_concurrent_orders,response_speed_label,school_verified,completion_rate,avg_rating,bio,experience" as const;
