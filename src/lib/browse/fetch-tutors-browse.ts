import { BROWSE_PAGE_SIZE, BROWSE_REQUEST_TIMEOUT_MS } from "@/lib/constants/pagination";
import { withTimeoutReject, normalizeError } from "@/lib/api/request";
import {
  applyTutorBrowseFilters,
  TUTOR_BROWSE_SELECT,
  type TutorBrowseFilters,
} from "@/lib/browse/tutor-browse-filters";
import { sortBrowseTutors } from "@/lib/tutor/display-sort";
import type { TutorProfile } from "@/types/database";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";

type BrowseListResult<T> = {
  data: T[] | null;
  count: number | null;
  error: PostgrestError | null;
};

export interface TutorsBrowsePageResult {
  tutors: TutorProfile[];
  count: number;
  page: number;
  hasMore: boolean;
  error: string | null;
}

export async function fetchTutorsBrowsePage(
  supabase: SupabaseClient,
  filters: TutorBrowseFilters,
  page: number
): Promise<TutorsBrowsePageResult> {
  const safePage = Math.max(1, page);
  const from = (safePage - 1) * BROWSE_PAGE_SIZE;

  try {
    const query = applyTutorBrowseFilters(
      supabase.from("tutor_profiles").select(TUTOR_BROWSE_SELECT, { count: "exact" }),
      filters
    ).range(from, from + BROWSE_PAGE_SIZE - 1);

    const { data, count, error } = await withTimeoutReject<BrowseListResult<TutorProfile>>(
      query as PromiseLike<BrowseListResult<TutorProfile>>,
      BROWSE_REQUEST_TIMEOUT_MS,
      "加载老师列表"
    );

    if (error) {
      return {
        tutors: [],
        count: 0,
        page: safePage,
        hasMore: false,
        error: error.message,
      };
    }

    const total = count ?? 0;
    const totalPages = Math.ceil(total / BROWSE_PAGE_SIZE);

    return {
      tutors: sortBrowseTutors((data ?? []) as TutorProfile[]),
      count: total,
      page: safePage,
      hasMore: safePage < totalPages,
      error: null,
    };
  } catch (err) {
    const apiErr = normalizeError(err, "加载老师列表");
    return {
      tutors: [],
      count: 0,
      page: safePage,
      hasMore: false,
      error: apiErr.message,
    };
  }
}
