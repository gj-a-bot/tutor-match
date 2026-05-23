"use client";

import { Suspense, memo, useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RequestCard } from "@/components/request/request-card";
import { BrowseInfiniteList } from "@/components/list/browse-infinite-list";
import { BrowseListSkeleton } from "@/components/list/list-states";
import {
  requestFiltersFromSearchParams,
  requestFiltersKey,
} from "@/lib/browse/request-browse-filters";
import {
  fetchApplicationsForRequests,
  fetchTutorProfileIdOnce,
} from "@/lib/tutor/apply-state-cache";
import type { MineApplicationItem } from "@/app/api/applications/mine/route";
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

  const [appsMap, setAppsMap] = useState<Record<string, MineApplicationItem>>({});
  const [appsLoaded, setAppsLoaded] = useState(false);
  const [tutorProfileId, setTutorProfileId] = useState<string | null | undefined>(
    undefined
  );

  const onItemsChange = useCallback(
    (items: ParentRequest[]) => {
      if (!showTutorIncome || !items.length) {
        setAppsLoaded(true);
        return;
      }
      const ids = items.map((r) => r.id);
      setAppsLoaded(false);
      void Promise.all([
        fetchApplicationsForRequests(ids),
        fetchTutorProfileIdOnce(),
      ]).then(([map, profileId]) => {
        setAppsMap(map);
        setTutorProfileId(profileId);
        setAppsLoaded(true);
      });
    },
    [showTutorIncome]
  );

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
      onItemsChange={onItemsChange}
      renderItem={(req) => (
        <RequestCard
          request={req}
          showTutorIncome={showTutorIncome}
          initialApplied={Boolean(appsMap[req.id])}
          initialApplication={appsMap[req.id] ?? null}
          applicationsLoaded={appsLoaded}
          tutorProfileId={tutorProfileId}
        />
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
