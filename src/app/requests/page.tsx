import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { RequestCard } from "@/components/request/request-card";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/constants/pagination";
import { FilterSkeleton, SearchBarSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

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

  const buildPageUrl = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v);
    });
    sp.set("page", String(p));
    return `/requests?${sp.toString()}`;
  };

  return (
    <Box className="mx-auto max-w-7xl px-4 py-6 sm:py-8 lg:px-8">
      <Box className="mb-6 sm:mb-8 flex flex-wrap items-center justify-between gap-4">
        <Box>
          <h1 className="text-xl sm:text-2xl font-bold text-boss-dark">找需求</h1>
          <p className="mt-1 text-sm text-gray-500">浏览各类学习需求，接单或沟通</p>
        </Box>
        <Link href="/requests/new">
          <Button variant="boss" size="sm" className="sm:size-default">发布需求</Button>
        </Link>
      </Box>
      <Box className="mb-6">
        <Suspense fallback={<SearchBarSkeleton />}>
          <SearchBar placeholder="搜索方向、年级、描述…" />
        </Suspense>
      </Box>
      <Box className="grid gap-6 lg:gap-8 lg:grid-cols-[240px_1fr]">
        <Suspense fallback={<FilterSkeleton />}>
          <FilterPanel mode="requests" />
        </Suspense>
        <Box>
          <Box className="grid gap-4 md:grid-cols-2">
            {(requests || []).map((req) => (
              <RequestCard key={req.id} request={req} />
            ))}
          </Box>
          {(!requests || requests.length === 0) && (
            <Box className="py-20 text-center text-gray-500">暂无符合条件的需求</Box>
          )}
          <Pagination page={page} totalPages={totalPages} buildPageUrl={buildPageUrl} />
        </Box>
      </Box>
    </Box>
  );
}
