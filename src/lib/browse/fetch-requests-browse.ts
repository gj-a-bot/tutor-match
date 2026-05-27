import { BROWSE_PAGE_SIZE, BROWSE_REQUEST_TIMEOUT_MS } from "@/lib/constants/pagination";
import { withTimeoutReject, normalizeError } from "@/lib/api/request";
import {
  applyRequestBrowseFilters,
  type RequestBrowseFilters,
} from "@/lib/platform/request-browse-query";
import { sortRequestsForBrowse } from "@/lib/platform/request-lifecycle";
import type { ParentRequest } from "@/types/database";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";

type BrowseListResult<T> = {
  data: T[] | null;
  count: number | null;
  error: PostgrestError | null;
};

export interface RequestsBrowsePageResult {
  requests: ParentRequest[];
  count: number;
  page: number;
  hasMore: boolean;
  error: string | null;
}

export async function fetchRequestsBrowsePage(
  supabase: SupabaseClient,
  filters: RequestBrowseFilters,
  page: number
): Promise<RequestsBrowsePageResult> {
  const safePage = Math.max(1, page);
  const from = (safePage - 1) * BROWSE_PAGE_SIZE;
  const to = from + BROWSE_PAGE_SIZE - 1;

  try {
    const query = applyRequestBrowseFilters(
      supabase.from("parent_requests"),
      filters
    ).range(from, to);

    const { data, count, error } = await withTimeoutReject<BrowseListResult<ParentRequest>>(
      query as PromiseLike<BrowseListResult<ParentRequest>>,
      BROWSE_REQUEST_TIMEOUT_MS,
      "加载需求列表"
    );

    if (error) {
      return {
        requests: [],
        count: 0,
        page: safePage,
        hasMore: false,
        error: error.message,
      };
    }

    const rows = (data ?? []) as ParentRequest[];
    const sorted =
      !filters.lifecycle || filters.lifecycle === "all"
        ? sortRequestsForBrowse(rows)
        : rows;

    const total = count ?? 0;
    const totalPages = Math.ceil(total / BROWSE_PAGE_SIZE);

    return {
      requests: sorted,
      count: total,
      page: safePage,
      hasMore: safePage < totalPages,
      error: null,
    };
  } catch (err) {
    const apiErr = normalizeError(err, "加载需求列表");
    return {
      requests: [],
      count: 0,
      page: safePage,
      hasMore: false,
      error: apiErr.message,
    };
  }
}
