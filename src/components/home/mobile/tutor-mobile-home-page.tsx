"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Headphones, Megaphone, ChevronRight } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { safeFetchJson } from "@/lib/api/request";
import { NetworkFallback } from "@/components/common/network-fallback";
import { Skeleton } from "@/components/ui/skeleton";
import { TutorHomeRequestCard } from "@/components/home/mobile/tutor-home-request-card";
import type { ParentRequest } from "@/types/database";
import type { MineApplicationItem } from "@/app/api/applications/mine/route";

interface TutorMobileHomePageProps {
  registeredTutorCount: number;
}

interface TutorHomeSummary {
  totalIncome: number;
  avgRating: number | null;
  completedOrders: number;
  todayAcceptedCount: number;
}

export function TutorMobileHomePage({ registeredTutorCount }: TutorMobileHomePageProps) {
  const router = useRouter();
  const { user } = useUser();
  const [query, setQuery] = useState("");
  const [summary, setSummary] = useState<TutorHomeSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [requests, setRequests] = useState<ParentRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsFailed, setRequestsFailed] = useState(false);
  const [appliedMap, setAppliedMap] = useState<Record<string, MineApplicationItem>>({});

  const todayCount =
    summary?.todayAcceptedCount ??
    Math.max(3, Math.min(registeredTutorCount, 28));

  const loadSummary = useCallback(async () => {
    if (!user) return;
    setSummaryLoading(true);
    const { data } = await safeFetchJson<TutorHomeSummary>("/api/tutor/home-summary", undefined, {
      label: "加载教学数据",
      timeoutMs: 8000,
    });
    setSummary(data);
    setSummaryLoading(false);
  }, [user]);

  const loadRequests = useCallback(async () => {
    setRequestsLoading(true);
    setRequestsFailed(false);
    const { data, error } = await safeFetchJson<{ requests: ParentRequest[] }>(
      "/api/home/requests",
      undefined,
      { label: "加载推荐订单", timeoutMs: 10000, retries: 1 }
    );
    setRequestsLoading(false);
    if (error || !data) {
      setRequestsFailed(true);
      return;
    }
    const list = data.requests ?? [];
    setRequests(list);
    if (list.length > 0 && user) {
      const ids = list.map((r) => r.id).join(",");
      const mine = await safeFetchJson<{
        applications: Record<string, MineApplicationItem>;
      }>(`/api/applications/mine?requestIds=${ids}`, undefined, {
        label: "投递状态",
        timeoutMs: 8000,
      });
      if (mine.data?.applications) {
        setAppliedMap(mine.data.applications);
      }
    }
  }, [user]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadRequests(), 80);
    return () => clearTimeout(t);
  }, [loadRequests]);

  useEffect(() => {
    if (!user) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && requests.length > 0) {
        void loadRequests();
      }
    }, 25000);
    return () => clearInterval(t);
  }, [user, requests.length, loadRequests]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/requests?q=${encodeURIComponent(q)}` : "/requests");
  };

  return (
    <div className="md:hidden pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
      <header className="sticky top-0 z-40 border-b border-[#F9A825]/25 bg-gradient-to-b from-[#FFE082]/95 via-[#FFD54F]/92 to-[#FFD54F]/88 px-3 py-2 backdrop-blur-md safe-area-pt">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex min-w-0 items-center gap-1.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1a1a1a] text-xs font-black text-[#FFD54F]">
              教
            </div>
            <span className="truncate text-[15px] font-bold text-[#1a1a1a]">优学家教</span>
          </Link>
          <Link
            href="/messages"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/95 shadow-sm active:scale-95"
            aria-label="联系客服"
          >
            <Headphones className="h-4 w-4 text-[#1a1a1a]" />
          </Link>
        </div>
      </header>

      <div className="space-y-3 px-3 pt-2.5">
        {/* Banner：暖米 + 天蓝渐变，与插画浅蓝圆底融合 */}
        <section className="relative overflow-hidden rounded-2xl border border-[#B3E5FC]/35 shadow-[0_6px_24px_rgba(79,195,247,0.12)]">
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#FFF8E7] via-[#F0F7FF] to-[#D6EEFC]"
            aria-hidden
          />
          <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#81D4FA]/25 blur-[2px]" />
          <div className="absolute -left-6 bottom-0 h-28 w-28 rounded-full bg-[#FFE082]/35" />
          <div className="absolute right-[38%] top-3 h-12 w-12 rounded-full bg-white/55" />
          <div className="absolute left-[42%] bottom-2 h-8 w-8 rounded-full bg-[#4FC3F7]/15" />

          <div className="relative min-h-[132px] px-4 py-4">
            <div className="flex items-end gap-1">
              <div className="min-w-0 flex-1 pb-0.5">
                <span className="inline-flex items-center rounded-full border border-[#81D4FA]/30 bg-white/75 px-2.5 py-0.5 text-[10px] font-semibold text-[#0277BD] shadow-sm">
                  大学生家教专区
                </span>
                <h1 className="mt-2 text-[22px] font-black leading-[1.15] tracking-tight text-[#1a1a1a]">
                  做家教
                  <br />
                  赚生活费
                </h1>
                <p className="mt-1.5 text-[13px] font-bold leading-snug text-[#37474F]">
                  时间自由 · 收入可观 · 成长加分
                </p>
                <p className="mt-1 text-[11px] text-[#546E7A]">海量家长需求 · 就近接单</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {["平台审核", "客服撮合", "快速到账"].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-white/65 px-2 py-0.5 text-[10px] font-medium text-[#455A64] shadow-sm"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="relative h-[118px] w-[108px] shrink-0">
                <div
                  className="absolute bottom-0 left-1/2 h-[104px] w-[104px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#E1F5FE] to-[#B3E5FC]/75 shadow-inner"
                  aria-hidden
                />
                <div
                  className="absolute bottom-1 left-1/2 h-[96px] w-[96px] -translate-x-1/2 rounded-full bg-[#E3F2FD]/90"
                  aria-hidden
                />
                <Image
                  src="/xingxiang.png"
                  alt="大学生家教"
                  fill
                  className="relative z-10 object-contain object-bottom drop-shadow-[0_6px_12px_rgba(3,169,244,0.15)]"
                  sizes="108px"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* 搜索需求 */}
        <section className="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
          <form onSubmit={onSearch}>
            <div className="flex items-center gap-2 rounded-full border border-[#FFE082] bg-[#FFFDE7] px-3 py-2.5">
              <Search className="h-4 w-4 shrink-0 text-[#F9A825]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索科目、年级、城区…"
                className="min-w-0 flex-1 bg-transparent text-[13px] text-[#1a1a1a] outline-none placeholder:text-gray-400"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[#FFD54F] px-3 py-1 text-xs font-bold text-[#1a1a1a]"
              >
                搜索
              </button>
            </div>
          </form>
        </section>

        {/* 滚动通知 */}
        <Link
          href="/requests"
          className="flex items-center gap-2 overflow-hidden rounded-xl bg-white px-3 py-2.5 shadow-sm active:bg-gray-50"
        >
          <Megaphone className="h-4 w-4 shrink-0 text-[#FF6F00]" />
          <p className="min-w-0 flex-1 truncate text-xs text-gray-700">
            <span className="font-semibold text-[#FF6F00]">
              已有 {todayCount} 位大学生
            </span>
            <span> 今日成功接单</span>
          </p>
          <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-[#5c4d00]">
            查看更多
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        {/* 我的教学数据 */}
        <section className="overflow-hidden rounded-2xl border border-[#FFE082]/40 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#FFF8E1] to-[#FFFDE7] px-3 py-2">
            <h2 className="text-[14px] font-bold text-[#1a1a1a]">我的教学数据</h2>
          </div>
          <div className="grid grid-cols-3 divide-x divide-gray-100 px-1 py-3">
            {summaryLoading ? (
              <>
                <Skeleton className="mx-auto h-10 w-16" />
                <Skeleton className="mx-auto h-10 w-16" />
                <Skeleton className="mx-auto h-10 w-16" />
              </>
            ) : (
              <>
                <div className="text-center">
                  <p className="text-lg font-black text-[#FF6F00]">
                    ¥{summary?.totalIncome ?? 0}
                  </p>
                  <p className="text-[10px] text-gray-500">总收入</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-black text-[#1a1a1a]">
                    {summary?.avgRating != null
                      ? Number(summary.avgRating).toFixed(1)
                      : "—"}
                  </p>
                  <p className="text-[10px] text-gray-500">综合评分</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-black text-[#00BE6E]">
                    {summary?.completedOrders ?? 0}
                  </p>
                  <p className="text-[10px] text-gray-500">完成单数</p>
                </div>
              </>
            )}
          </div>
          <div className="space-y-2 border-t px-3 py-3">
            <Link
              href="/requests"
              className="flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#FFD54F] via-[#FFC107] to-[#FFB300] text-[15px] font-black text-[#1a1a1a] shadow-md active:scale-[0.98]"
            >
              去接单赚钱
            </Link>
            <Link
              href="/my-applications"
              className="block text-center text-xs font-medium text-[#5c4d00] underline"
            >
              查看我的投递进度
            </Link>
          </div>
        </section>

        {/* 精选订单 */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#1a1a1a]">精选订单推荐</h2>
            <Link
              href="/requests"
              className="flex items-center gap-0.5 text-xs font-semibold text-[#5c4d00]"
            >
              全部订单
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {requestsLoading && requests.length === 0 && (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-[140px] w-full rounded-2xl" />
              ))}
            </div>
          )}

          {requestsFailed && !requestsLoading && (
            <NetworkFallback compact onRetry={() => void loadRequests()} />
          )}

          {!requestsLoading && !requestsFailed && requests.length === 0 && (
            <p className="rounded-xl bg-white py-8 text-center text-sm text-gray-400">
              暂无开放需求，稍后再来看看
            </p>
          )}

          <div className="space-y-2.5">
            {requests.map((req) => (
              <TutorHomeRequestCard
                key={req.id}
                request={req}
                initialApplied={Boolean(appliedMap[req.id])}
                application={appliedMap[req.id] ?? null}
              />
            ))}
          </div>
        </section>

        <footer className="py-3 text-center">
          <p className="text-[12px] font-semibold text-gray-600">做家教 上优学</p>
          <p className="mt-0.5 text-[10px] text-gray-400">—— 单多 · 钱快 · 人靠谱 ——</p>
        </footer>
      </div>
    </div>
  );
}
