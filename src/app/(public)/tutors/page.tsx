import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { BrowseStickyHeader } from "@/components/search/browse-sticky-header";
import { TutorsBrowseList } from "@/components/tutor/tutors-browse-list";
import { Pagination } from "@/components/ui/pagination";
import { BROWSE_PAGE_SIZE } from "@/lib/constants/pagination";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import { checkTutorsBrowseAccess } from "@/lib/platform/tutors-access";
import { isVipParent } from "@/lib/platform/membership";
import { fetchTutorsBrowsePage } from "@/lib/browse/fetch-tutors-browse";
import {
  tutorFiltersFromSearchParams,
  tutorFiltersToSearchParams,
} from "@/lib/browse/tutor-browse-filters";
import { VipTutorsBlocked } from "@/components/platform/vip-tutors-blocked";
import type { Profile } from "@/types/database";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

export default async function TutorsPage({ searchParams: params }: PageProps) {
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const filters = tutorFiltersFromSearchParams(params);
  const supabase = await createClient();

  const access = await checkTutorsBrowseAccess(supabase);
  if (!access.allowed) {
    if (access.reason === "guest") {
      redirect(`/auth/login?redirect=${encodeURIComponent("/tutors")}`);
    }
    return <VipTutorsBlocked reason={access.reason} />;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let isVip = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role,parent_membership,vip_expires_at,is_banned,ban_until")
      .eq("id", user.id)
      .maybeSingle();
    isVip = isVipParent(profile as Profile | null);
  }

  const browseResult = await fetchTutorsBrowsePage(supabase, filters, page);
  const totalPages = Math.ceil(browseResult.count / BROWSE_PAGE_SIZE);

  const buildPageUrl = (p: number) => {
    const sp = tutorFiltersToSearchParams(filters, p);
    return `/tutors?${sp.toString()}`;
  };

  return (
    <div className="page-container">
      <div className="mb-4">
        <h1 className="text-xl font-bold text-boss-dark sm:text-2xl">辅导</h1>
        <p className="mt-1 text-sm text-gray-500">学长学姐 · VIP 可浏览全平台大学生</p>
      </div>

      <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-8">
        <Suspense fallback={<div className="hidden lg:block h-64 animate-pulse rounded-xl bg-gray-100" />}>
          <FilterPanel mode="tutors" />
        </Suspense>

        <div>
          <BrowseStickyHeader
            mode="tutors"
            searchSlot={
              <Suspense fallback={<SearchBarSkeleton />}>
                <SearchBar placeholder="搜索姓名、学校、科目…" />
              </Suspense>
            }
          />

          <TutorsBrowseList
            initialTutors={browseResult.error ? undefined : browseResult.tutors}
            initialPage={page}
            hasMore={browseResult.hasMore}
            isVip={isVip}
          />

          <div className="mt-6 hidden md:block">
            <Pagination page={page} totalPages={totalPages} buildPageUrl={buildPageUrl} />
          </div>
        </div>
      </div>
    </div>
  );
}
