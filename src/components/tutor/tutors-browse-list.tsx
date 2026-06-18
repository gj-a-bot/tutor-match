"use client";

import { Suspense, memo } from "react";
import { useSearchParams } from "next/navigation";
import { TutorCard } from "@/components/tutor/tutor-card";
import { BrowseInfiniteList } from "@/components/list/browse-infinite-list";
import { BrowseListSkeleton } from "@/components/list/list-states";
import { tutorFiltersFromSearchParams, tutorFiltersKey } from "@/lib/browse/tutor-browse-filters";
import type { TutorProfile } from "@/types/database";

interface TutorsBrowseListProps {
  initialTutors?: TutorProfile[];
  initialPage?: number;
  hasMore?: boolean;
  isVip: boolean;
  contactQuota?: number;
  replacementContactBonus?: number;
  proactiveContactFrozen?: boolean;
  lockedContactTutorId?: string | null;
  /** 与 /tutors 区分缓存（家长中心用 parent-tutors） */
  cacheKind?: "tutors" | "parent-tutors";
}

function TutorsBrowseListInner({
  initialTutors,
  initialPage = 1,
  hasMore = false,
  isVip,
  contactQuota = 1,
  replacementContactBonus = 0,
  proactiveContactFrozen = false,
  lockedContactTutorId = null,
  cacheKind = "tutors",
}: TutorsBrowseListProps) {
  const searchParams = useSearchParams();
  const filters = tutorFiltersFromSearchParams(searchParams);
  const filtersKey = tutorFiltersKey(filters);

  return (
    <BrowseInfiniteList
      cacheKind={cacheKind}
      dataKey="tutors"
      filtersKey={filtersKey}
      apiPath="/api/browse/tutors"
      initialItems={initialTutors}
      initialPage={initialPage}
      initialHasMore={hasMore}
      keyExtractor={(t) => t.id}
      emptyText="暂无符合条件的学长学姐"
      layout="grid"
      renderItem={(tutor) => (
        <TutorCard
          tutor={tutor}
          showContact={
            isVip || contactQuota > 0 || replacementContactBonus > 0
          }
          isVip={isVip}
          contactQuota={contactQuota}
          replacementContactBonus={replacementContactBonus}
          proactiveContactFrozen={proactiveContactFrozen}
          lockedContactTutorId={lockedContactTutorId}
        />
      )}
    />
  );
}

export const TutorsBrowseList = memo(function TutorsBrowseList(
  props: TutorsBrowseListProps
) {
  return (
    <Suspense fallback={<BrowseListSkeleton count={6} layout="grid" />}>
      <TutorsBrowseListInner {...props} />
    </Suspense>
  );
});
