"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { safeFetchJson } from "@/lib/api/request";
import { BROWSE_REQUEST_TIMEOUT_MS } from "@/lib/constants/pagination";
import {
  readBrowseListCache,
  writeBrowseListCache,
} from "@/lib/browse/browse-list-cache";
import { useToast } from "@/contexts/toast-context";

export type BrowseDataKey = "tutors" | "requests";

interface BrowseApiResponse<T> {
  tutors?: T[];
  requests?: T[];
  page: number;
  hasMore: boolean;
  error?: string;
}

interface UseBrowseListOptions<T> {
  /** 缓存命名空间（如 tutors / parent-tutors / requests） */
  cacheKind: string;
  filtersKey: string;
  apiPath: string;
  dataKey: BrowseDataKey;
  initialItems?: T[];
  initialPage?: number;
  initialHasMore?: boolean;
  keyExtractor: (item: T) => string;
  /** 为 false 时跳过请求（如无权限） */
  enabled?: boolean;
}

export function useBrowseList<T>({
  cacheKind,
  filtersKey,
  apiPath,
  dataKey,
  initialItems,
  initialPage = 1,
  initialHasMore = false,
  keyExtractor,
  enabled = true,
}: UseBrowseListOptions<T>) {
  const searchParams = useSearchParams();
  const { error: toastError } = useToast();
  const inflightRef = useRef<string | null>(null);
  const restoredRef = useRef(false);

  const [items, setItems] = useState<T[]>(initialItems ?? []);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(!initialItems?.length && enabled);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const persistCache = useCallback(
    (nextItems: T[], nextPage: number, nextHasMore: boolean) => {
      writeBrowseListCache(cacheKind, filtersKey, {
        items: nextItems,
        page: nextPage,
        hasMore: nextHasMore,
        scrollY: typeof window !== "undefined" ? window.scrollY : 0,
      });
    },
    [cacheKind, filtersKey]
  );

  const fetchPage = useCallback(
    async (pageNum: number, append: boolean) => {
      if (!enabled) return;

      const requestId = `${filtersKey}:${pageNum}:${append}`;
      if (inflightRef.current === requestId) return;
      inflightRef.current = requestId;

      if (append) setLoadingMore(true);
      else setLoading(true);

      setFailed(false);
      setErrorMessage(null);

      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(pageNum));

      const { data, error } = await safeFetchJson<BrowseApiResponse<T>>(
        `${apiPath}?${params.toString()}`,
        undefined,
        {
          label: dataKey === "tutors" ? "加载老师" : "加载需求",
          timeoutMs: BROWSE_REQUEST_TIMEOUT_MS,
          retries: 1,
        }
      );

      inflightRef.current = null;

      if (append) setLoadingMore(false);
      else setLoading(false);

      if (error || !data) {
        setFailed(true);
        setErrorMessage(error?.message ?? "网络异常，请重试");
        toastError(error?.message ?? "网络异常，请重试");
        return;
      }

      if (data.error) {
        setFailed(true);
        setErrorMessage(data.error);
        return;
      }

      const batch = (data[dataKey] as T[]) ?? [];
      setPage(data.page ?? pageNum);
      setHasMore(Boolean(data.hasMore));

      setItems((prev) => {
        const merged = append
          ? (() => {
              const ids = new Set(prev.map(keyExtractor));
              return [...prev, ...batch.filter((i) => !ids.has(keyExtractor(i)))];
            })()
          : batch;
        persistCache(merged, data.page ?? pageNum, Boolean(data.hasMore));
        return merged;
      });
    },
    [
      enabled,
      searchParams,
      apiPath,
      dataKey,
      keyExtractor,
      persistCache,
      toastError,
      filtersKey,
    ]
  );

  const refresh = useCallback(() => {
    void fetchPage(1, false);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (!hasMore || loadingMore || loading) return;
    void fetchPage(page + 1, true);
  }, [hasMore, loadingMore, loading, fetchPage, page]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    const cached = readBrowseListCache<T>(cacheKind, filtersKey);
    if (cached && cached.items.length > 0 && !restoredRef.current) {
      restoredRef.current = true;
      setItems(cached.items);
      setPage(cached.page);
      setHasMore(cached.hasMore);
      setLoading(false);
      setFailed(false);
      requestAnimationFrame(() => {
        window.scrollTo(0, cached.scrollY);
      });
      return;
    }

    if (initialItems && initialItems.length > 0 && !restoredRef.current) {
      restoredRef.current = true;
      setItems(initialItems);
      setPage(initialPage);
      setHasMore(initialHasMore);
      setLoading(false);
      persistCache(initialItems, initialPage, initialHasMore);
      return;
    }

    restoredRef.current = true;
    void fetchPage(1, false);
  }, [
    enabled,
    cacheKind,
    filtersKey,
    initialItems,
    initialPage,
    initialHasMore,
    fetchPage,
    persistCache,
  ]);

  useEffect(() => {
    if (!enabled) return;
    return () => {
      writeBrowseListCache(cacheKind, filtersKey, {
        items,
        page,
        hasMore,
        scrollY: window.scrollY,
      });
    };
  }, [cacheKind, filtersKey, items, page, hasMore, enabled]);

  useEffect(() => {
    restoredRef.current = false;
  }, [filtersKey]);

  return {
    items,
    loading,
    loadingMore,
    hasMore,
    failed,
    errorMessage,
    refresh,
    loadMore,
  };
}
