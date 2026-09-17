import { Suspense } from "react";
import Link from "next/link";
import { FilePlus, ArrowRight } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { BrowseStickyHeader } from "@/components/search/browse-sticky-header";
import { TutorsBrowseList } from "@/components/tutor/tutors-browse-list";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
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
import { OrgRecruitmentHub } from "@/components/parent/org-recruitment-hub";
import { ParentFindModeSwitch } from "@/components/parent/parent-find-mode-switch";
import { isOrgAccountParent, isOrgVerifiedParent } from "@/lib/platform/membership";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

/** 家长：找学长 + 发布需求；机构：招聘枢纽 */
export default async function ParentHubPage({ searchParams: params }: PageProps) {
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const filters = tutorFiltersFromSearchParams(params);
  const supabase = await createClient();

  const access = await checkTutorsBrowseAccess(supabase);
  if (!access.allowed) {
    if (access.reason === "guest") {
      redirect(`/auth/login?redirect=${encodeURIComponent("/parent")}`);
    }
    return <VipTutorsBlocked reason={access.reason} parentHub />;
  }

  if (access.profile.role === "parent" && isOrgAccountParent(access.profile)) {
    const status = access.profile.org_cert_status;
    return (
      <OrgRecruitmentHub
        verified={isOrgVerifiedParent(access.profile)}
        pending={status === "pending"}
        rejected={status === "rejected"}
        orgName={access.profile.org_name}
      />
    );
  }

  let isVip = false;
  let contactQuota = 1;
  let replacementContactBonus = 0;
  let proactiveContactFrozen = false;
  let lockedContactTutorId: string | null = null;
  if (access.allowed && access.profile.role === "parent") {
    const ctx = await getParentBrowseContext(supabase, access.profile);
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
    return `/parent?${sp.toString()}`;
  };

  return (
    <div className="page-container">
      <div className="mb-4">
        <h1 className="text-xl font-bold text-boss-dark sm:text-2xl">找学长学姐</h1>
        <p className="mt-1 text-sm text-gray-500">
          浏览学习伙伴 · 同时可发布需求等待投递
        </p>
      </div>

      <ParentFindModeSwitch
        mode="tutors"
        tutorsHref="/parent"
        institutionsHref="/institutions?audience=parent"
      />

      <Link
        href="/requests/new"
        className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-[#00BE6E]/30 bg-gradient-to-r from-[#E8FFF3] to-white p-4 shadow-card transition-shadow hover:shadow-card-hover sm:p-5"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#00BE6E] text-white">
            <FilePlus className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-boss-dark">发布学习需求</p>
            <p className="text-xs text-gray-500 sm:text-sm">
              {isVip
                ? "VIP 无限发布，需求优先展示在首页"
                : "普通家长每月最多发布 3 次，等待学习伙伴投递"}
            </p>
          </div>
        </div>
        <Button variant="boss" size="sm" className="shrink-0 pointer-events-none">
          去发布
          <ArrowRight className="ml-1 h-4 w-4" />
        </Button>
      </Link>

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
            cacheKind="parent-tutors"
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
