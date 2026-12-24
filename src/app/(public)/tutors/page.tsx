import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { BrowseStickyHeader } from "@/components/search/browse-sticky-header";
import { TutorsBrowseList } from "@/components/tutor/tutors-browse-list";
import { Pagination } from "@/components/ui/pagination";
import { BROWSE_PAGE_SIZE } from "@/lib/constants/pagination";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import { checkTutorsBrowseAccess } from "@/lib/platform/tutors-access";
import { getParentBrowseContext } from "@/lib/platform/parent-browse-context";
import { fetchTutorsBrowsePage } from "@/lib/browse/fetch-tutors-browse";
import {
  tutorFiltersFromSearchParams,
  tutorFiltersToSearchParams,
} from "@/lib/browse/tutor-browse-filters";
import { VipTutorsBlocked } from "@/components/platform/vip-tutors-blocked";
import { ParentFindModeSwitch } from "@/components/parent/parent-find-mode-switch";
import { OrgRecruitmentHub } from "@/components/parent/org-recruitment-hub";
import { isOrgAccountParent, isOrgVerifiedParent } from "@/lib/platform/membership";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

export default async function TutorsPage({ searchParams: params }: PageProps) {
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const filters = tutorFiltersFromSearchParams(params);
  const supabase = await createClient();

  const access = await checkTutorsBrowseAccess(supabase);
  // 游客可浏览列表（数据源为 043 的脱敏视图 tutor_public_profiles），
  // 但不获得任何联系额度；tutor / forbidden 仍按原逻辑拦截。
  if (!access.allowed && access.reason !== "guest") {
    return <VipTutorsBlocked reason={access.reason} />;
  }
  const viewerProfile = access.allowed ? access.profile : null;

  if (viewerProfile?.role === "parent" && isOrgAccountParent(viewerProfile)) {
    const status = viewerProfile.org_cert_status;
    return (
      <OrgRecruitmentHub
        verified={isOrgVerifiedParent(viewerProfile)}
        pending={status === "pending"}
        rejected={status === "rejected"}
        orgName={viewerProfile.org_name}
      />
    );
  }

  let isVip = false;
  let contactQuota = viewerProfile ? 1 : 0;
  let replacementContactBonus = 0;
  let proactiveContactFrozen = false;
  let lockedContactTutorId: string | null = null;
  if (viewerProfile?.role === "parent") {
    const ctx = await getParentBrowseContext(supabase, viewerProfile);
    isVip = ctx.isVip;
    contactQuota = ctx.contactQuota;
    replacementContactBonus = ctx.replacementContactBonus;
    proactiveContactFrozen = ctx.proactiveContactFrozen;
    lockedContactTutorId = ctx.lockedContactTutorId;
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
        <p className="mt-1 text-sm text-gray-500">
          可选择找大学生一对一，或浏览认证机构服务
        </p>
      </div>

      <ParentFindModeSwitch
        mode="tutors"
        tutorsHref="/tutors"
        institutionsHref="/institutions?audience=parent"
      />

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
            contactQuota={contactQuota}
            replacementContactBonus={replacementContactBonus}
            proactiveContactFrozen={proactiveContactFrozen}
            lockedContactTutorId={lockedContactTutorId}
          />

          <div className="mt-6 hidden md:block">
            <Pagination page={page} totalPages={totalPages} buildPageUrl={buildPageUrl} />
          </div>
        </div>
      </div>
    </div>
  );
}
