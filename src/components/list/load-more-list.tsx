"use client";

import { memo, useCallback, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LoadMoreListProps<T> {
  initialItems: T[];
  initialPage: number;
  hasMore: boolean;
  apiPath: string;
  renderItem: (item: T) => ReactNode;
  keyExtractor: (item: T) => string;
  emptyText?: string;
  /** single：需求列表紧凑单列；grid：学长卡片网格 */
  layout?: "single" | "grid";
}

function LoadMoreListInner<T>({
  initialItems,
  initialPage,
  hasMore: initialHasMore,
  apiPath,
  renderItem,
  keyExtractor,
  emptyText = "暂无数据",
  layout = "grid",
}: LoadMoreListProps<T>) {
  const searchParams = useSearchParams();
  const [items, setItems] = useState(initialItems);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(page + 1));
      const res = await fetch(`${apiPath}?${params}`);
      const data = await res.json();
      const nextKey = apiPath.includes("tutors") ? "tutors" : "requests";
      const next = (data[nextKey] as T[]) ?? [];
      setItems((prev) => {
        const ids = new Set(prev.map(keyExtractor));
        return [...prev, ...next.filter((i) => !ids.has(keyExtractor(i)))];
      });
      setPage(page + 1);
      setHasMore(Boolean(data.hasMore));
    } catch {
      /* keep state */
    }
    setLoading(false);
  }, [loading, hasMore, page, searchParams, apiPath, keyExtractor]);

  if (items.length === 0) {
    return <p className="py-16 text-center text-sm text-gray-500">{emptyText}</p>;
  }

  return (
    <>
      <div
        className={
          layout === "single"
            ? "flex flex-col gap-2"
            : "grid gap-3 sm:grid-cols-2 sm:gap-4"
        }
      >
        {items.map((item) => renderItem(item))}
      </div>
      {hasMore && (
        <div className="mt-6 flex justify-center pb-4">
          <Button
            variant="outline"
            className="min-h-[44px] w-full max-w-xs"
            disabled={loading}
            onClick={() => void loadMore()}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                加载中…
              </>
            ) : (
              "加载更多"
            )}
          </Button>
        </div>
      )}
    </>
  );
}

export const LoadMoreList = memo(LoadMoreListInner) as typeof LoadMoreListInner;
