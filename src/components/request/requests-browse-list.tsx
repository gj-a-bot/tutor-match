"use client";

import { Suspense, memo } from "react";
import { useSearchParams } from "next/navigation";
import { RequestCard } from "@/components/request/request-card";
import { BrowseInfiniteList } from "@/components/list/browse-infinite-list";
import { BrowseListSkeleton } from "@/components/list/list-states";
import {
  requestFiltersFromSearchParams,
  requestFiltersKey,
} from "@/lib/browse/request-browse-filters";
import type { ParentRequest } from "@/types/database";

interface RequestsBrowseListProps {
  initialRequests?: ParentRequest[];
  initialPage?: number;
  hasMore?: boolean;
  showTutorIncome?: boolean;
}

function RequestsBrowseListInner({
  initialRequests,
  initialPage = 1,
  hasMore = false,
  showTutorIncome = false,
}: RequestsBrowseListProps) {
  const searchParams = useSearchParams();
  const filters = requestFiltersFromSearchParams(searchParams);
  const filtersKey = requestFiltersKey(filters);

  return (
    <BrowseInfiniteList
      cacheKind="requests"
      dataKey="requests"
      filtersKey={filtersKey}
      apiPath="/api/browse/requests"
      initialItems={initialRequests}
      initialPage={initialPage}
      initialHasMore={hasMore}
      keyExtractor={(r) => r.id}
      layout="single"
      emptyText="暂无符合条件的需求"
      renderItem={(req) => (
        <RequestCard request={req} showTutorIncome={showTutorIncome} />
      )}
    />
  );
}

export const RequestsBrowseList = memo(function RequestsBrowseList(
  props: RequestsBrowseListProps
) {
  return (
    <Suspense fallback={<BrowseListSkeleton count={4} layout="single" />}>
      <RequestsBrowseListInner {...props} />
    </Suspense>
  );
});
