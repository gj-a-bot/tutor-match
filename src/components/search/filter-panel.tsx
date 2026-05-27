"use client";

import { memo, Suspense } from "react";
import { FilterForm } from "@/components/search/filter-form";
import type { FilterMode } from "@/components/search/filter-types";

export type { FilterMode };

interface FilterPanelProps {
  mode: FilterMode;
}

function FilterPanelComponent({ mode }: FilterPanelProps) {
  return (
    <div className="hidden lg:block rounded-xl border bg-white p-4 sm:p-5 shadow-card lg:sticky lg:top-20">
      <FilterForm mode={mode} />
    </div>
  );
}

export function FilterPanel(props: FilterPanelProps) {
  return (
    <Suspense fallback={<div className="hidden lg:block h-64 animate-pulse rounded-xl bg-gray-100" />}>
      <FilterPanelComponent {...props} />
    </Suspense>
  );
}
