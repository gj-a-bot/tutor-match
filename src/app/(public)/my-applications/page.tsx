"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { MobileTopBar } from "@/components/layout/mobile-top-bar";
import { ApplicationStatusBadge } from "@/components/application/application-status-badge";
import { NetworkFallback } from "@/components/common/network-fallback";
import { Skeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";
import type { MineApplicationItem } from "@/app/api/applications/mine/route";

type ApplicationRow = MineApplicationItem & {
  request?: {
    id: string;
    subject: string;
    grade: string;
    region: string;
  } | null;
};

export default function MyApplicationsPage() {
  const router = useRouter();
  const { user, profile, authLoading } = useUser();
  const [list, setList] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/applications/mine/list", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        console.warn("my-applications:", data.error);
        setFailed(true);
        return;
      }
      setList(data.applications ?? []);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/auth/login?redirect=/my-applications");
      return;
    }
    if (profile?.role !== "tutor") {
      router.replace("/requests");
      return;
    }
    void load();
  }, [authLoading, user, profile?.role, router, load]);

  useEffect(() => {
    if (!user || profile?.role !== "tutor") return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 25000);
    return () => clearInterval(t);
  }, [user, profile?.role, load]);

  return (
    <Box className="min-h-dvh bg-[#f5f6f8] pb-8">
      <MobileTopBar title="我的投递" subtitle="查看家长处理进度" backHref="/" />

      <Box className="mx-auto max-w-2xl space-y-3 px-3 py-4">
        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {failed && !loading && (
          <NetworkFallback compact onRetry={() => void load()} />
        )}

        {!loading && !failed && list.length === 0 && (
          <p className="rounded-2xl bg-white py-12 text-center text-sm text-gray-500 shadow-sm">
            暂无投递记录，去首页接单吧
          </p>
        )}

        {list.map((item) => (
          <Box
            key={item.id}
            className="rounded-2xl border bg-white p-4 shadow-sm"
          >
            <Box className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                {item.request ? (
                  <>
                    <p className="font-bold text-[#1a1a1a]">
                      {item.request.subject} · {item.request.grade}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">{item.request.region}</p>
                  </>
                ) : (
                  <p className="text-sm text-gray-500">需求信息</p>
                )}
                <p className="mt-1 text-[10px] text-gray-400">
                  投递于{" "}
                  {formatDistanceToNow(new Date(item.createdAt), {
                    addSuffix: true,
                    locale: zhCN,
                  })}
                </p>
              </div>
              <ApplicationStatusBadge label={item.label} tone={item.tone} />
            </Box>
            <p className="mt-2 text-xs text-gray-500">
              {item.tone === "waiting" &&
                "家长尚未查看您的简历，请耐心等待"}
              {item.tone === "pending" && "家长已查看，等待接受或拒绝"}
              {item.tone === "accepted" && "家长已接受，可通过客服继续沟通"}
              {item.tone === "rejected" && "该需求家长已选择其他伙伴"}
            </p>
          </Box>
        ))}

        <Link
          href="/requests"
          className="block text-center text-sm text-[#00BE6E] underline"
        >
          继续浏览需求
        </Link>
      </Box>
    </Box>
  );
}
