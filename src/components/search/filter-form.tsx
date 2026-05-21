"use client";

import { memo } from "react";
import { useSearchParams } from "next/navigation";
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
import { useFilterSearch } from "@/hooks/use-filter-search";
import { REQUEST_LIFECYCLE_FILTER_TABS } from "@/lib/platform/request-lifecycle";
import type { FilterMode } from "@/components/search/filter-types";

interface FilterFormProps {
  mode: FilterMode;
  onApplied?: () => void;
}

/** 避免 Select 嵌套在 Dialog 内时与焦点陷阱冲突，导致选项需点两次 */
const FILTER_SELECT_PROPS = { modal: false as const };

function FilterFormComponent({ mode, onApplied }: FilterFormProps) {
  const searchParams = useSearchParams();
  const { values, update, updateParam, reset, regionKey } = useFilterSearch(mode, onApplied);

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
        <Select
          {...FILTER_SELECT_PROPS}
          value={values.subject}
          onValueChange={(v) => update("subject", v)}
        >
          <SelectTrigger className="min-h-[44px] sm:min-h-10">
            <SelectValue placeholder="全部方向" />
          </SelectTrigger>
          <SelectContent className="z-[200] max-h-72">
            <SubjectSelectOptions includeAll />
          </SelectContent>
        </Select>
      </div>

      {mode === "requests" && (
        <div className="space-y-2">
          <Label>需求状态</Label>
          <Select
            {...FILTER_SELECT_PROPS}
            value={searchParams.get("lifecycle") || "all"}
            onValueChange={(v) => updateParam("lifecycle", v === "all" ? "" : v)}
          >
            <SelectTrigger className="min-h-[44px] sm:min-h-10">
              <SelectValue placeholder="可报名" />
            </SelectTrigger>
            <SelectContent className="z-[200]">
              {REQUEST_LIFECYCLE_FILTER_TABS.map((tab) => (
                <SelectItem key={tab.value} value={tab.value}>
                  {tab.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {mode === "requests" && (
        <div className="space-y-2">
          <Label>年级</Label>
          <Select
            {...FILTER_SELECT_PROPS}
            value={values.grade}
            onValueChange={(v) => update("grade", v)}
          >
            <SelectTrigger className="min-h-[44px] sm:min-h-10">
              <SelectValue placeholder="全部年级" />
            </SelectTrigger>
            <SelectContent className="z-[200]">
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
          {...FILTER_SELECT_PROPS}
          value={values[regionKey]}
          onValueChange={(v) => update(regionKey, v)}
        >
          <SelectTrigger className="min-h-[44px] sm:min-h-10">
            <SelectValue placeholder="全部地区" />
          </SelectTrigger>
          <SelectContent className="z-[200] max-h-72">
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
        <Select
          {...FILTER_SELECT_PROPS}
          value={values.mode}
          onValueChange={(v) => update("mode", v)}
        >
          <SelectTrigger className="min-h-[44px] sm:min-h-10">
            <SelectValue placeholder="全部" />
          </SelectTrigger>
          <SelectContent className="z-[200]">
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
                onBlur={(e) => updateParam("minRate", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>最高时薪</Label>
              <Input
                type="number"
                placeholder="500"
                className="min-h-[44px] sm:min-h-10"
                defaultValue={searchParams.get("maxRate") || ""}
                onBlur={(e) => updateParam("maxRate", e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>标签</Label>
            <Select
              {...FILTER_SELECT_PROPS}
              value={values.tag}
              onValueChange={(v) => update("tag", v)}
            >
              <SelectTrigger className="min-h-[44px] sm:min-h-10">
                <SelectValue placeholder="全部标签" />
              </SelectTrigger>
              <SelectContent className="z-[200]">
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
