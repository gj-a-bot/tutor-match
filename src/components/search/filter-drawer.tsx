"use client";

import { memo, useState, Suspense } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FilterForm } from "@/components/search/filter-form";
import { FilterChips } from "@/components/search/filter-chips";
import type { FilterMode } from "@/components/search/filter-types";

function FilterDrawerInner({ mode }: { mode: FilterMode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <div className="flex items-center gap-2">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="shrink-0 min-h-[40px] gap-1.5">
              <SlidersHorizontal className="h-4 w-4" />
              筛选
            </Button>
          </DialogTrigger>
          <DialogContent
            sheet
            className="overflow-y-auto"
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle>筛选条件</DialogTitle>
            </DialogHeader>
            <FilterForm mode={mode} onApplied={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>
      <div className="mt-2">
        <Suspense fallback={null}>
          <FilterChips mode={mode} />
        </Suspense>
      </div>
    </div>
  );
}

export const FilterDrawer = memo(FilterDrawerInner);
