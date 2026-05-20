"use client";

import { memo, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { REGIONS, GRADES, TAGS } from "@/lib/constants";
import { SubjectSelectOptions } from "@/components/search/subject-select-options";
import type { FilterMode } from "@/components/search/filter-types";

interface FilterFormProps {
  mode: FilterMode;
  onApplied?: () => void;
}

function FilterFormComponent({ mode, onApplied }: FilterFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
      onApplied?.();
    },
    [router, pathname, searchParams, onApplied]
  );

  const reset = useCallback(() => {
    router.push(pathname);
    onApplied?.();
  }, [router, pathname, onApplied]);

  const current = useCallback(
    (key: string) => searchParams.get(key) || "all",
    [searchParams]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-boss-dark">筛选条件</h3>
        <Button variant="ghost" size="sm" onClick={reset} className="text-gray-500 min-h-[40px]">
          重置
        </Button>
      </div>

      <div className="space-y-2">
        <Label>科目 / 方向</Label>
        <Select value={current("subject")} onValueChange={(v) => update("subject", v)}>
          <SelectTrigger className="min-h-[44px] sm:min-h-10">
            <SelectValue placeholder="全部方向" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SubjectSelectOptions includeAll />
          </SelectContent>
        </Select>
      </div>

      {mode === "requests" && (
        <div className="space-y-2">
          <Label>年级</Label>
          <Select value={current("grade")} onValueChange={(v) => update("grade", v)}>
            <SelectTrigger className="min-h-[44px] sm:min-h-10">
              <SelectValue placeholder="全部年级" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部年级</SelectItem>
              {GRADES.map((g) => (
                <SelectItem key={g} value={g}>
                  {g}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label>{mode === "tutors" ? "地区" : "区域"}</Label>
        <Select
          value={current(mode === "tutors" ? "city" : "region")}
          onValueChange={(v) => update(mode === "tutors" ? "city" : "region", v)}
        >
          <SelectTrigger className="min-h-[44px] sm:min-h-10">
            <SelectValue placeholder="全部地区" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="all">全部地区</SelectItem>
            {REGIONS.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>授课方式</Label>
        <Select value={current("mode")} onValueChange={(v) => update("mode", v)}>
          <SelectTrigger className="min-h-[44px] sm:min-h-10">
            <SelectValue placeholder="全部" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部</SelectItem>
            <SelectItem value="online">线上</SelectItem>
            <SelectItem value="offline">线下</SelectItem>
            <SelectItem value="both">线上/线下</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {mode === "tutors" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>最低时薪</Label>
              <Input
                type="number"
                placeholder="0"
                className="min-h-[44px] sm:min-h-10"
                defaultValue={searchParams.get("minRate") || ""}
                onBlur={(e) => update("minRate", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>最高时薪</Label>
              <Input
                type="number"
                placeholder="500"
                className="min-h-[44px] sm:min-h-10"
                defaultValue={searchParams.get("maxRate") || ""}
                onBlur={(e) => update("maxRate", e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>标签</Label>
            <Select value={current("tag")} onValueChange={(v) => update("tag", v)}>
              <SelectTrigger className="min-h-[44px] sm:min-h-10">
                <SelectValue placeholder="全部标签" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部标签</SelectItem>
                {TAGS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}
    </div>
  );
}

export const FilterForm = memo(FilterFormComponent);
