"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const THRESHOLD = 64;

/** 下拉刷新不抢占文件选择、按钮等交互 */
function isPullRefreshBlockedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      "input, textarea, select, button, label, a, [data-no-pull], [contenteditable='true']"
    )
  );
}

interface PullToRefreshProps {
  children: ReactNode;
  onRefresh: () => void | Promise<void>;
  className?: string;
  /** 外层滚动容器 className */
  scrollClassName?: string;
  disabled?: boolean;
}

/** 移动端下拉刷新（微信风格） */
export function PullToRefresh({
  children,
  onRefresh,
  className,
  scrollClassName,
  disabled = false,
}: PullToRefreshProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const pulling = useRef(false);
  const pullRef = useRef(0);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const runRefresh = useCallback(async () => {
    setRefreshing(true);
    setPull(THRESHOLD);
    try {
      await onRefreshRef.current();
    } finally {
      setRefreshing(false);
      setPull(0);
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || disabled) return;

    const onTouchStart = (e: TouchEvent) => {
      if (refreshing) return;
      if (isPullRefreshBlockedTarget(e.target)) return;
      if (el.scrollTop > 2) return;
      pulling.current = true;
      startY.current = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (isPullRefreshBlockedTarget(e.target)) {
        pulling.current = false;
        setPull(0);
        return;
      }
      if (!pulling.current || refreshing) return;
      if (el.scrollTop > 2) {
        pulling.current = false;
        setPull(0);
        return;
      }
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 12 && dy > pullRef.current) {
        const next = Math.min(dy * 0.45, THRESHOLD + 24);
        pullRef.current = next;
        setPull(next);
        if (dy > 16 && el.scrollTop <= 0) e.preventDefault();
      } else if (dy < 0) {
        pulling.current = false;
        pullRef.current = 0;
        setPull(0);
      }
    };

    const onTouchEnd = () => {
      if (!pulling.current) return;
      pulling.current = false;
      const shouldRefresh = pullRef.current >= THRESHOLD;
      if (shouldRefresh) {
        void runRefresh();
      } else {
        pullRef.current = 0;
        setPull(0);
      }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [disabled, refreshing, runRefresh]);

  const indicatorHeight = refreshing ? THRESHOLD : pull;

  return (
    <div className={cn("relative flex min-h-0 flex-1 flex-col", className)}>
      <div
        ref={scrollRef}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-y-contain",
          scrollClassName
        )}
      >
        <div
          className="flex items-center justify-center overflow-hidden text-xs text-gray-500 transition-[height]"
          style={{ height: indicatorHeight }}
          aria-hidden={indicatorHeight === 0}
        >
          {refreshing ? (
            <span className="flex items-center gap-1.5 py-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#00BE6E]" />
              刷新中…
            </span>
          ) : pull >= THRESHOLD ? (
            <span className="py-2">松开刷新</span>
          ) : pull > 16 ? (
            <span className="py-2">下拉刷新</span>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
}
