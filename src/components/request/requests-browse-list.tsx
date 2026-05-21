"use client";

import { Suspense, memo } from "react";
import { useSearchParams } from "next/navigation";
import { RequestCard } from "@/components/request/request-card";
import { LoadMoreList } from "@/components/list/load-more-list";
import type { ParentRequest } from "@/types/database";

interface RequestsBrowseListProps {
  initialRequests: ParentRequest[];
  initialPage: number;
  hasMore: boolean;
  showTutorIncome?: boolean;
}

function RequestsBrowseListInner({
  initialRequests,
  initialPage,
  hasMore,
  showTutorIncome = false,
}: RequestsBrowseListProps) {
  const searchParams = useSearchParams();
  const listKey = searchParams.toString();

  return (
    <LoadMoreList
      key={listKey}
      initialItems={initialRequests}
      initialPage={initialPage}
      hasMore={hasMore}
      apiPath="/api/browse/requests"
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
    <Suspense fallback={<p className="py-12 text-center text-gray-400">加载中…</p>}>
      <RequestsBrowseListInner {...props} />
    </Suspense>
  );
});
