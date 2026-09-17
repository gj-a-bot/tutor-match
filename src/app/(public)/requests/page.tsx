import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { BrowseStickyHeader } from "@/components/search/browse-sticky-header";
import { RequestsBrowseList } from "@/components/request/requests-browse-list";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { BROWSE_PAGE_SIZE } from "@/lib/constants/pagination";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import { fetchRequestsBrowsePage } from "@/lib/browse/fetch-requests-browse";
import { requestFiltersFromSearchParams } from "@/lib/browse/request-browse-filters";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

export default async function RequestsPage({ searchParams: params }: PageProps) {
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const filters = requestFiltersFromSearchParams(params);
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let showTutorIncome = false;
  if (user) {
    const { data: viewer } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (viewer?.role === "parent") {
      const { data: parentProfile } = await supabase
        .from("profiles")
        .select("org_verified,org_cert_status")
        .eq("id", user.id)
        .maybeSingle();
      const isOrg =
        parentProfile?.org_verified === true ||
        parentProfile?.org_cert_status === "pending" ||
        parentProfile?.org_cert_status === "approved" ||
        parentProfile?.org_cert_status === "rejected";
      redirect(isOrg ? "/parent" : "/tutors");
    }
    showTutorIncome = viewer?.role === "tutor";
  }

  const browseResult = await fetchRequestsBrowsePage(supabase, filters, page);
  const totalPages = Math.ceil(browseResult.count / BROWSE_PAGE_SIZE);

  const buildPageUrl = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v);
    });
    sp.set("page", String(p));
    return `/requests?${sp.toString()}`;
  };

  return (
    <div className="page-container">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-boss-dark sm:text-2xl">找需求</h1>
          <p className="mt-1 text-sm text-gray-500">
            状态一目了然，已结束需求仍可查看详情
          </p>
        </div>
        <Link href="/requests/new" className="w-full sm:w-auto">
          <Button variant="boss" className="w-full sm:w-auto">
            发布需求
          </Button>
        </Link>
      </div>

      <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-8">
        <Suspense fallback={<div className="hidden lg:block h-64 animate-pulse rounded-xl bg-gray-100" />}>
          <FilterPanel mode="requests" />
        </Suspense>

        <div>
          <BrowseStickyHeader
            mode="requests"
            searchSlot={
              <Suspense fallback={<SearchBarSkeleton />}>
                <SearchBar placeholder="搜索方向、年级、描述…" />
              </Suspense>
            }
          />

          <RequestsBrowseList
            initialRequests={browseResult.error ? undefined : browseResult.requests}
            initialPage={page}
            hasMore={browseResult.hasMore}
            showTutorIncome={showTutorIncome}
          />

          <div className="mt-6 hidden md:block">
            <Pagination page={page} totalPages={totalPages} buildPageUrl={buildPageUrl} />
          </div>
        </div>
      </div>
    </div>
  );
}
