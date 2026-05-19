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
import { Box } from "@/components/ui/box";

export type FilterMode = "tutors" | "requests";

interface FilterPanelProps {
  mode: FilterMode;
}

function FilterPanelComponent({ mode }: FilterPanelProps) {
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
    },
    [router, pathname, searchParams]
  );

  const reset = useCallback(() => {
    router.push(pathname);
  }, [router, pathname]);

  const current = useCallback(
    (key: string) => searchParams.get(key) || "all",
    [searchParams]
  );

  return (
    <Box className="rounded-xl border bg-white p-4 sm:p-5 shadow-card space-y-4 lg:sticky lg:top-20">
      <Box className="flex items-center justify-between">
        <h3 className="font-semibold text-boss-dark">筛选条件</h3>
        <Button variant="ghost" size="sm" onClick={reset} className="text-gray-500">
          重置
        </Button>
      </Box>

      <Box className="space-y-2">
        <Label>方向</Label>
        <Select value={current("subject")} onValueChange={(v) => update("subject", v)}>
          <SelectTrigger>
            <SelectValue placeholder="全部方向" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SubjectSelectOptions includeAll />
          </SelectContent>
        </Select>
      </Box>

      {mode === "requests" && (
        <Box className="space-y-2">
          <Label>年级</Label>
          <Select value={current("grade")} onValueChange={(v) => update("grade", v)}>
            <SelectTrigger>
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
        </Box>
      )}

      <Box className="space-y-2">
        <Label>{mode === "tutors" ? "地区" : "区域"}</Label>
        <Select
          value={current(mode === "tutors" ? "city" : "region")}
          onValueChange={(v) => update(mode === "tutors" ? "city" : "region", v)}
        >
          <SelectTrigger>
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
      </Box>

      <Box className="space-y-2">
        <Label>授课方式</Label>
        <Select value={current("mode")} onValueChange={(v) => update("mode", v)}>
          <SelectTrigger>
            <SelectValue placeholder="全部" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部</SelectItem>
            <SelectItem value="online">线上</SelectItem>
            <SelectItem value="offline">线下</SelectItem>
            <SelectItem value="both">线上/线下</SelectItem>
          </SelectContent>
        </Select>
      </Box>

      {mode === "tutors" && (
        <>
          <Box className="grid grid-cols-2 gap-3">
            <Box className="space-y-2">
              <Label>最低时薪</Label>
              <Input
                type="number"
                placeholder="0"
                defaultValue={searchParams.get("minRate") || ""}
                onBlur={(e) => update("minRate", e.target.value)}
              />
            </Box>
            <Box className="space-y-2">
              <Label>最高时薪</Label>
              <Input
                type="number"
                placeholder="500"
                defaultValue={searchParams.get("maxRate") || ""}
                onBlur={(e) => update("maxRate", e.target.value)}
              />
            </Box>
          </Box>
          <Box className="space-y-2">
            <Label>标签</Label>
            <Select value={current("tag")} onValueChange={(v) => update("tag", v)}>
              <SelectTrigger>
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
          </Box>
        </>
      )}
    </Box>
  );
}

export const FilterPanel = memo(FilterPanelComponent);
