import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { BrowseStickyHeader } from "@/components/search/browse-sticky-header";
import { RequestsBrowseList } from "@/components/request/requests-browse-list";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/constants/pagination";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import type { ParentRequest } from "@/types/database";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

export default async function RequestsPage({ searchParams: params }: PageProps) {
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const supabase = await createClient();

  let query = supabase
    .from("parent_requests")
    .select(
      "id,user_id,subject,grade,region,teaching_mode,budget_min,budget_max,description,status,created_at",
      { count: "exact" }
    )
    .eq("status", "approved");

  if (params.q) {
    query = query.or(
      `subject.ilike.%${params.q}%,description.ilike.%${params.q}%,grade.ilike.%${params.q}%`
    );
  }
  if (params.subject && params.subject !== "all") {
    query = query.eq("subject", params.subject);
  }
  if (params.grade && params.grade !== "all") {
    query = query.eq("grade", params.grade);
  }
  if (params.region && params.region !== "all") {
    query = query.eq("region", params.region);
  }
  if (params.mode && params.mode !== "all") {
    query = query.eq("teaching_mode", params.mode);
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data: requests, count } = await query
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  const totalPages = Math.ceil((count || 0) / PAGE_SIZE);
  const hasMore = page < totalPages;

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
          <p className="mt-1 text-sm text-gray-500">Boss 式职位列表，快速浏览接单</p>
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
            initialRequests={(requests || []) as ParentRequest[]}
            initialPage={page}
            hasMore={hasMore}
          />

          <div className="mt-6 hidden md:block">
            <Pagination page={page} totalPages={totalPages} buildPageUrl={buildPageUrl} />
          </div>
        </div>
      </div>
    </div>
  );
}
