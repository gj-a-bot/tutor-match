"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { safeFetchJson } from "@/lib/api/request";
import { NetworkFallback } from "@/components/common/network-fallback";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/contexts/toast-context";
import type { ParentRequest } from "@/types/database";

function RequestsStripSkeleton() {
  return (
    <div className="-mx-1 flex gap-2 overflow-hidden px-1">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[88px] w-[168px] shrink-0 rounded-xl" />
      ))}
    </div>
  );
}

interface HomeRequestsLazyProps {
  enabled: boolean;
}

/** 首屏后懒加载「最新需求」横滑列表 */
export function HomeRequestsLazy({ enabled }: HomeRequestsLazyProps) {
  const { error: toastError } = useToast();
  const [requests, setRequests] = useState<ParentRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    const { data, error } = await safeFetchJson<{ requests: ParentRequest[] }>(
      "/api/home/requests",
      undefined,
      { label: "加载需求", timeoutMs: 10_000, retries: 1 }
    );
    setLoading(false);
    if (error || !data) {
      setFailed(true);
      toastError(error?.message ?? "加载需求失败");
      return;
    }
    setRequests(data.requests ?? []);
  }, [toastError]);

  useEffect(() => {
    if (!enabled) return;
    const t = window.setTimeout(() => void load(), 120);
    return () => clearTimeout(t);
  }, [enabled, load]);

  if (!enabled) return null;

  if (loading && requests.length === 0) {
    return <RequestsStripSkeleton />;
  }

  if (failed && requests.length === 0) {
    return (
      <NetworkFallback compact onRetry={() => void load()} retrying={loading} />
    );
  }

  if (requests.length === 0) return null;

  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
      {requests.map((req) => (
        <Link
          key={req.id}
          href={`/requests/${req.id}`}
          className="w-[168px] shrink-0 rounded-xl border border-[#FFE082]/40 bg-[#FFFDE7] p-2.5 active:scale-[0.98]"
        >
          <p className="text-[12px] font-bold text-[#1a1a1a]">
            {req.subject} · {req.grade}
          </p>
          <p className="mt-0.5 text-[10px] text-gray-500">{req.region}</p>
          <p className="mt-1.5 text-[12px] font-bold text-[#F9A825]">
            ¥{req.hourly_rate ?? req.budget_max ?? "面议"}/时
          </p>
        </Link>
      ))}
    </div>
  );
}
