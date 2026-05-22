import { Suspense } from "react";
import Link from "next/link";
import { FilePlus, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SearchBar } from "@/components/search/search-bar";
import { FilterPanel } from "@/components/search/filter-panel";
import { BrowseStickyHeader } from "@/components/search/browse-sticky-header";
import { TutorsBrowseList } from "@/components/tutor/tutors-browse-list";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/constants/pagination";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import { redirect } from "next/navigation";
import { checkTutorsBrowseAccess } from "@/lib/platform/tutors-access";
import { isVipParent } from "@/lib/platform/membership";
import { VipTutorsBlocked } from "@/components/platform/vip-tutors-blocked";
import type { Profile, TutorProfile } from "@/types/database";

export const revalidate = 30;

interface PageProps {
  searchParams: Record<string, string | undefined>;
}

/** VIP 家长：找学长 + 发布需求整合入口 */
export default async function ParentHubPage({ searchParams: params }: PageProps) {
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const supabase = await createClient();

  const access = await checkTutorsBrowseAccess(supabase);
  if (!access.allowed) {
    if (access.reason === "guest") {
      redirect(`/auth/login?redirect=${encodeURIComponent("/parent")}`);
    }
    return <VipTutorsBlocked reason={access.reason} parentHub />;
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
              所有家长免费发布，学习伙伴会主动投递简历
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
