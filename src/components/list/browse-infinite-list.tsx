"use client";

import {
  memo,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { Loader2 } from "lucide-react";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useBrowseList, type BrowseDataKey } from "@/hooks/use-browse-list";
import {
  BrowseListEmpty,
  BrowseListError,
  BrowseListSkeleton,
} from "@/components/list/list-states";

const ROW_ESTIMATE_GRID = 200;
const ROW_ESTIMATE_SINGLE = 140;

interface BrowseInfiniteListProps<T> {
  cacheKind: string;
  dataKey: BrowseDataKey;
  filtersKey: string;
  apiPath: string;
  initialItems?: T[];
  initialPage?: number;
  initialHasMore?: boolean;
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  emptyText?: string;
  layout?: "single" | "grid";
  enabled?: boolean;
  /** 列表数据变化时回调（用于批量预取等） */
  onItemsChange?: (items: T[]) => void;
}

function BrowseInfiniteListInner<T>({
  cacheKind,
  dataKey,
  filtersKey,
  apiPath,
  initialItems,
  initialPage,
  initialHasMore,
  keyExtractor,
  renderItem,
  emptyText = "暂无数据",
  layout = "grid",
  enabled = true,
  onItemsChange,
}: BrowseInfiniteListProps<T>) {
  const isMobile = useIsMobile(true);
  const effectiveLayout = isMobile ? "single" : layout;
  const listAnchorRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  const {
    items,
    loading,
    loadingMore,
    hasMore,
    failed,
    errorMessage,
    refresh,
    loadMore,
  } = useBrowseList({
    cacheKind,
    filtersKey,
    apiPath,
    dataKey,
    initialItems,
    initialPage,
    initialHasMore,
    keyExtractor,
    enabled,
  });

  const useVirtual = isMobile && items.length >= 15;

  useEffect(() => {
    onItemsChange?.(items);
  }, [items, onItemsChange]);

  useEffect(() => {
    if (!useVirtual || !listAnchorRef.current) return;
    const update = () => {
      setScrollMargin(listAnchorRef.current?.offsetTop ?? 0);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [useVirtual, items.length]);

  const virtualizer = useWindowVirtualizer({
    count: items.length,
    estimateSize: () => ROW_ESTIMATE_SINGLE,
    overscan: 5,
    scrollMargin,
  });

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "200px", threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadMore, items.length]);

  if (!enabled) {
    return null;
  }

  if (loading && items.length === 0) {
    return (
      <BrowseListSkeleton
        count={effectiveLayout === "single" ? 4 : 6}
        layout={effectiveLayout}
      />
    );
  }

  if (failed && items.length === 0) {
    return (
      <BrowseListError
        message={errorMessage ?? undefined}
        onRetry={refresh}
        retrying={loading}
      />
    );
  }

  if (!loading && items.length === 0) {
    return <BrowseListEmpty message={emptyText} />;
  }

  const gridContent = (
    <div
      className={
        effectiveLayout === "single"
          ? "flex flex-col gap-2"
          : "grid gap-3 sm:grid-cols-2 sm:gap-4"
      }
    >
      {items.map((item) => (
        <div key={keyExtractor(item)} className="contain-content">
          {renderItem(item)}
        </div>
      ))}
    </div>
  );

  const virtualContent = (
    <div ref={listAnchorRef} className="relative w-full">
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: "100%",
          position: "relative",
        }}
      >
        {virtualizer.getVirtualItems().map((vRow) => {
          const item = items[vRow.index];
          if (!item) return null;
          return (
            <div
              key={vRow.key}
              data-index={vRow.index}
              ref={virtualizer.measureElement}
              className="absolute left-0 top-0 w-full pb-2"
              style={{
                transform: `translateY(${vRow.start - scrollMargin}px)`,
              }}
            >
              {renderItem(item)}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {failed && items.length > 0 && (
        <div className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          部分数据加载失败，请下拉重试
          <button
            type="button"
            className="ml-2 font-semibold text-[#00BE6E]"
            onClick={refresh}
          >
            重试
          </button>
        </div>
      )}

      {useVirtual ? virtualContent : gridContent}

      <div ref={sentinelRef} className="h-1 w-full" aria-hidden />

      {hasMore && (
        <div className="mt-4 flex justify-center pb-6">
          {loadingMore ? (
            <span className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              加载中…
            </span>
          ) : (
            <button
              type="button"
              className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-8 text-sm font-medium text-gray-700 active:bg-gray-50"
              onClick={loadMore}
            >
              加载更多
            </button>
          )}
        </div>
      )}
    </>
  );
}

export const BrowseInfiniteList = memo(
  BrowseInfiniteListInner
) as typeof BrowseInfiniteListInner;
