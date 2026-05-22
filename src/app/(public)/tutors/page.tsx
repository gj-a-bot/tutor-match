import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { BrowseStickyHeader } from "@/components/search/browse-sticky-header";
import { TutorsBrowseList } from "@/components/tutor/tutors-browse-list";
import { Pagination } from "@/components/ui/pagination";
import { PAGE_SIZE } from "@/lib/constants/pagination";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import { checkTutorsBrowseAccess } from "@/lib/platform/tutors-access";
import { isVipParent } from "@/lib/platform/membership";
import { VipTutorsBlocked } from "@/components/platform/vip-tutors-blocked";
import type { Profile, TutorProfile } from "@/types/database";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

export default async function TutorsPage({ searchParams: params }: PageProps) {
  const page = Math.max(1, parseInt(params.page || "1", 10));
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

  let query = supabase
    .from("tutor_profiles")
    .select(
      "id,user_id,name,school,major,subjects,hourly_rate,regions,teaching_mode,tags,avatar_url,status,view_count,created_at,current_status,active_order_count,completed_order_count,max_concurrent_orders,response_speed_label,school_verified,completion_rate,avg_rating",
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
  const hasMore = page < totalPages;

  const buildPageUrl = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v);
    });
    sp.set("page", String(p));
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
            initialTutors={(tutors || []) as TutorProfile[]}
            initialPage={page}
            hasMore={hasMore}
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
