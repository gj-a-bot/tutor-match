"use client";

import { memo, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import type { FilterMode } from "@/components/search/filter-types";

const LABELS: Record<string, string> = {
  subject: "科目",
  grade: "年级",
  city: "地区",
  region: "地区",
  mode: "方式",
  minRate: "最低价",
  maxRate: "最高价",
  tag: "标签",
  q: "搜索",
};

function FilterChipsComponent({ mode }: { mode: FilterMode }) {
  const searchParams = useSearchParams();

  const chips = useMemo(() => {
    const keys =
      mode === "tutors"
        ? ["q", "subject", "city", "mode", "minRate", "maxRate", "tag"]
        : ["q", "subject", "grade", "region", "mode"];

    return keys
      .map((key) => {
        const v = searchParams.get(key);
        if (!v || v === "all") return null;
        const label = LABELS[key] ?? key;
        return { key, label: `${label}: ${v}` };
      })
      .filter(Boolean) as { key: string; label: string }[];
  }, [searchParams, mode]);

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <span
          key={c.key}
          className="inline-flex items-center gap-1 rounded-full bg-[#E8FFF3] px-2.5 py-1 text-xs text-[#00A35C]"
        >
          {c.label}
        </span>
      ))}
    </div>
  );
}

export const FilterChips = memo(FilterChipsComponent);
