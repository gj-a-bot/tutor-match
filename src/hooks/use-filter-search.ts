"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { FilterMode } from "@/components/search/filter-types";

export type FilterValues = {
  subject: string;
  grade: string;
  city: string;
  region: string;
  mode: string;
  tag: string;
};

const DEFAULT_VALUES: FilterValues = {
  subject: "all",
  grade: "all",
  city: "all",
  region: "all",
  mode: "all",
  tag: "all",
};

function fromSearchParams(sp: URLSearchParams): FilterValues {
  return {
    subject: sp.get("subject") || "all",
    grade: sp.get("grade") || "all",
    city: sp.get("city") || "all",
    region: sp.get("region") || "all",
    mode: sp.get("mode") || "all",
    tag: sp.get("tag") || "all",
  };
}

/**
 * 筛选 URL 同步：本地状态乐观更新，避免 Select 受控 value 滞后导致需点击两次。
 */
export function useFilterSearch(mode: FilterMode, onApplied?: () => void) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlValues = useMemo(() => fromSearchParams(searchParams), [searchParams]);
  const [values, setValues] = useState(urlValues);

  useEffect(() => {
    setValues(urlValues);
  }, [urlValues]);

  const regionKey: "city" | "region" = mode === "tutors" ? "city" : "region";

  const pushParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      params.delete("page");
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      onApplied?.();
    },
    [router, pathname, searchParams, onApplied]
  );

  const update = useCallback(
    (key: keyof FilterValues, value: string) => {
      setValues((prev) => ({ ...prev, [key]: value }));
      pushParams((params) => {
        if (value && value !== "all") {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });
    },
    [pushParams]
  );

  const updateParam = useCallback(
    (key: string, value: string) => {
      pushParams((params) => {
        if (value.trim()) {
          params.set(key, value.trim());
        } else {
          params.delete(key);
        }
      });
    },
    [pushParams]
  );

  const reset = useCallback(() => {
    setValues(DEFAULT_VALUES);
    router.replace(pathname, { scroll: false });
    onApplied?.();
  }, [router, pathname, onApplied]);

  return { values, update, updateParam, reset, regionKey };
}
