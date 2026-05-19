import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { TutorCard } from "@/components/tutor/tutor-card";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { Pagination } from "@/components/ui/pagination";
import { PAGE_SIZE } from "@/lib/constants/pagination";
import { SearchBarSkeleton, FilterSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";
import { checkTutorsBrowseAccess } from "@/lib/platform/tutors-access";
import { VipTutorsBlocked } from "@/components/platform/vip-tutors-blocked";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

export default async function TutorsPage({ searchParams: params }: PageProps) {
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const supabase = await createClient();

  const access = await checkTutorsBrowseAccess(supabase);
  if (!access.allowed) {
    return <VipTutorsBlocked reason={access.reason} />;
  }

  let query = supabase
    .from("tutor_profiles")
    .select(
      "id,user_id,name,school,major,subjects,hourly_rate,regions,teaching_mode,tags,avatar_url,status,view_count,created_at",
      { count: "exact" }
    )
    .eq("status", "approved");

  if (params.q) {
    query = query.or(
      `name.ilike.%${params.q}%,school.ilike.%${params.q}%,bio.ilike.%${params.q}%`
    );
  }
  if (params.subject && params.subject !== "all") {
    query = query.contains("subjects", [params.subject]);
  }
  if (params.city && params.city !== "all") {
    query = query.contains("regions", [params.city]);
  }
  if (params.mode && params.mode !== "all") {
    query = query.eq("teaching_mode", params.mode);
  }
  if (params.minRate) {
    query = query.gte("hourly_rate", parseInt(params.minRate, 10));
  }
  if (params.maxRate) {
    query = query.lte("hourly_rate", parseInt(params.maxRate, 10));
  }
  if (params.tag && params.tag !== "all") {
    query = query.contains("tags", [params.tag]);
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data: tutors, count } = await query
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  const totalPages = Math.ceil((count || 0) / PAGE_SIZE);

  const buildPageUrl = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v);
    });
    sp.set("page", String(p));
    return `/tutors?${sp.toString()}`;
  };

  return (
    <Box className="mx-auto max-w-7xl px-4 py-6 sm:py-8 lg:px-8">
      <Box className="mb-6 sm:mb-8">
        <h1 className="text-xl sm:text-2xl font-bold text-boss-dark">找学长学姐</h1>
        <p className="mt-1 text-sm text-gray-500">功课答疑、技能兴趣、学业成长，按需筛选</p>
      </Box>
      <Box className="mb-6">
        <Suspense fallback={<SearchBarSkeleton />}>
          <SearchBar placeholder="搜索姓名、学校、科目…" />
        </Suspense>
      </Box>
      <Box className="grid gap-6 lg:gap-8 lg:grid-cols-[240px_1fr]">
        <Suspense fallback={<FilterSkeleton />}>
          <FilterPanel mode="tutors" />
        </Suspense>
        <Box>
          <Box className="grid gap-4 sm:grid-cols-2">
            {(tutors || []).map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
          </Box>
          {(!tutors || tutors.length === 0) && (
            <Box className="py-20 text-center text-gray-500">暂无符合条件的学长学姐</Box>
          )}
          <Pagination page={page} totalPages={totalPages} buildPageUrl={buildPageUrl} />
        </Box>
      </Box>
    </Box>
  );
}
