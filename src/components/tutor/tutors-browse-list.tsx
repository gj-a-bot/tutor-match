"use client";

import { Suspense, memo } from "react";
import { useSearchParams } from "next/navigation";
import { TutorCard } from "@/components/tutor/tutor-card";
import { LoadMoreList } from "@/components/list/load-more-list";
import type { TutorProfile } from "@/types/database";

interface TutorsBrowseListProps {
  initialTutors: TutorProfile[];
  initialPage: number;
  hasMore: boolean;
  isVip: boolean;
}

function TutorsBrowseListInner({
  initialTutors,
  initialPage,
  hasMore,
  isVip,
}: TutorsBrowseListProps) {
  const searchParams = useSearchParams();
  const listKey = searchParams.toString();

  return (
    <LoadMoreList
      key={listKey}
      initialItems={initialTutors}
      initialPage={initialPage}
      hasMore={hasMore}
      apiPath="/api/browse/tutors"
      keyExtractor={(t) => t.id}
      emptyText="暂无符合条件的学长学姐"
      renderItem={(tutor) => (
        <TutorCard tutor={tutor} showContact={isVip} isVip={isVip} />
      )}
    />
  );
}

export const TutorsBrowseList = memo(function TutorsBrowseList(props: TutorsBrowseListProps) {
  return (
    <Suspense fallback={<p className="py-12 text-center text-gray-400">加载中…</p>}>
      <TutorsBrowseListInner {...props} />
    </Suspense>
  );
});
