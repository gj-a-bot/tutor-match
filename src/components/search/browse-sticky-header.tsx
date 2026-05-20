"use client";

import { Suspense, type ReactNode } from "react";
import { FilterDrawer } from "@/components/search/filter-drawer";
import type { FilterMode } from "@/components/search/filter-types";

interface BrowseStickyHeaderProps {
  mode: FilterMode;
  searchSlot: ReactNode;
}

export function BrowseStickyHeader({ mode, searchSlot }: BrowseStickyHeaderProps) {
  return (
    <div className="sticky-browse-header mb-4 space-y-3">
      {searchSlot}
      <Suspense fallback={null}>
        <FilterDrawer mode={mode} />
      </Suspense>
    </div>
  );
}
