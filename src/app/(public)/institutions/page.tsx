import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/search/search-bar";
import { BrowseStickyHeader } from "@/components/search/browse-sticky-header";
import { RequestsBrowseList } from "@/components/request/requests-browse-list";
import { Pagination } from "@/components/ui/pagination";
import { BROWSE_PAGE_SIZE } from "@/lib/constants/pagination";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import { fetchRequestsBrowsePage } from "@/lib/browse/fetch-requests-browse";
import { requestFiltersFromSearchParams } from "@/lib/browse/request-browse-filters";
import { checkTutorsBrowseAccess } from "@/lib/platform/tutors-access";
import { ParentFindModeSwitch } from "@/components/parent/parent-find-mode-switch";
import { OrgRecruitmentHub } from "@/components/parent/org-recruitment-hub";
import { isOrgAccountParent, isOrgVerifiedParent } from "@/lib/platform/membership";
import { VipTutorsBlocked } from "@/components/platform/vip-tutors-blocked";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

/** 家长：找机构（浏览机构面向家长的服务帖） */
export default async function InstitutionsPage({ searchParams: params }: PageProps) {
  if (params.audience !== "parent") {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v);
    });
    sp.set("audience", "parent");
    redirect(`/institutions?${sp.toString()}`);
  }

  const supabase = await createClient();
  const access = await checkTutorsBrowseAccess(supabase);

  if (!access.allowed) {
    if (access.reason === "guest") {
      redirect(`/auth/login?redirect=${encodeURIComponent("/institutions")}`);
    }
    return <VipTutorsBlocked reason={access.reason} />;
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

  const page = Math.max(1, parseInt(params.page || "1", 10));
  const filters = requestFiltersFromSearchParams(params);

  const browseResult = await fetchRequestsBrowsePage(supabase, filters, page);
  const totalPages = Math.ceil(browseResult.count / BROWSE_PAGE_SIZE);

  const buildPageUrl = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v);
    });
    sp.set("audience", "parent");
    sp.set("page", String(p));
    return `/institutions?${sp.toString()}`;
  };

  return (
    <div className="page-container">
      <div className="mb-4">
        <h1 className="text-xl font-bold text-boss-dark sm:text-2xl">找机构</h1>
        <p className="mt-1 text-sm text-gray-500">
          浏览认证补习机构发布的班课、托管与辅导服务
        </p>
      </div>

      <ParentFindModeSwitch
        mode="institutions"
        tutorsHref="/tutors"
        institutionsHref="/institutions?audience=parent"
      />

      <div>
        <BrowseStickyHeader
          mode="requests"
          searchSlot={
            <Suspense fallback={<SearchBarSkeleton />}>
              <SearchBar placeholder="搜索机构服务、科目…" />
            </Suspense>
          }
        />

        {browseResult.error ? (
          <p className="py-12 text-center text-sm text-gray-500">加载失败，请稍后重试</p>
        ) : browseResult.requests.length === 0 && page === 1 ? (
          <div className="rounded-2xl border bg-white px-4 py-12 text-center shadow-card">
            <p className="text-sm text-gray-500">暂无机构服务信息</p>
            <p className="mt-2 text-xs text-gray-400">
              您也可以{" "}
              <Link href="/tutors" className="text-[#00A35C] font-medium">
                找大学生一对一辅导
              </Link>
            </p>
          </div>
        ) : (
          <RequestsBrowseList
            initialRequests={browseResult.requests}
            initialPage={page}
            hasMore={browseResult.hasMore}
            showTutorIncome={false}
          />
        )}

        <div className="mt-6 hidden md:block">
          <Pagination page={page} totalPages={totalPages} buildPageUrl={buildPageUrl} />
        </div>
      </div>
    </div>
  );
}
