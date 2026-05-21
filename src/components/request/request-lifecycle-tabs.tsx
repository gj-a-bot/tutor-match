"use client";

import { memo, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  REQUEST_LIFECYCLE_FILTER_TABS,
  type RequestLifecycleFilter,
} from "@/lib/platform/request-lifecycle";

function RequestLifecycleTabsInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = (searchParams.get("lifecycle") || "all") as RequestLifecycleFilter;

  const setFilter = useCallback(
    (value: RequestLifecycleFilter) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === "all") {
        params.delete("lifecycle");
      } else {
        params.set("lifecycle", value);
      }
      params.delete("page");
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none"
      role="tablist"
      aria-label="需求状态筛选"
    >
      {REQUEST_LIFECYCLE_FILTER_TABS.map((tab) => {
        const active =
          tab.value === "all"
            ? !searchParams.get("lifecycle") || current === "all"
            : current === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setFilter(tab.value)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] sm:min-h-[32px]",
              active
                ? "bg-[#00BE6E] text-white shadow-sm"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export const RequestLifecycleTabs = memo(RequestLifecycleTabsInner);
