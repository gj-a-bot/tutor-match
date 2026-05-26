"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, ChevronRight, Package } from "lucide-react";
import type { ParentOrderReviewRow } from "@/lib/platform/tutor-reviews";
import { TutorReviewForm } from "@/components/reviews/tutor-review-form";
import { StarRatingDisplay } from "@/components/reviews/star-rating-input";
import { Button } from "@/components/ui/button";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  pending: "待开始",
  in_progress: "进行中",
  completed: "已完成",
  cancelled: "已取消",
  disputed: "争议中",
};

function OrderRow({
  order,
  expanded,
  onToggle,
  onReviewed,
}: {
  order: ParentOrderReviewRow;
  expanded: boolean;
  onToggle: () => void;
  onReviewed: () => void;
}) {
  return (
    <div className="rounded-2xl border bg-white shadow-card overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-4 text-left active:bg-gray-50"
      >
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#E8FFF3]">
          {order.tutor_avatar_url ? (
            <Image
              src={order.tutor_avatar_url}
              alt=""
              fill
              className="object-cover"
              sizes="44px"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center font-semibold text-[#00A35C]">
              {order.tutor_name.slice(0, 1)}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-boss-dark">{order.tutor_name}</p>
          <p className="text-xs text-gray-500">
            {order.tutor_school ?? "大学生"} · ¥{order.amount.toFixed(0)}
            {order.lesson_count ? ` · ${order.lesson_count} 课时` : ""}
          </p>
          <p className="mt-0.5 text-[11px] text-gray-400">
            {STATUS_LABEL[order.status] ?? order.status}
            {order.completed_at &&
              ` · ${new Date(order.completed_at).toLocaleDateString("zh-CN")}`}
          </p>
        </div>
        {order.canReview ? (
          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
            待评价
          </span>
        ) : order.review ? (
          <StarRatingDisplay rating={order.review.rating} />
        ) : null}
        <ChevronRight
          className={cn(
            "h-5 w-5 shrink-0 text-gray-300 transition-transform",
            expanded && "rotate-90"
          )}
        />
      </button>

      {expanded && order.canReview && (
        <div className="border-t bg-[#fafafa] p-4">
          <TutorReviewForm
            compact
            orderId={order.id}
            tutorUserId={order.tutor_id}
            tutorProfileId={order.tutor_profile_id}
            tutorName={order.tutor_name}
            tutorSchool={order.tutor_school}
            tutorAvatarUrl={order.tutor_avatar_url}
            orderAmount={order.amount}
            completedAt={order.completed_at}
            onSuccess={onReviewed}
          />
        </div>
      )}

      {expanded && order.review && (
        <div className="border-t bg-gray-50 px-4 py-3 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <StarRatingDisplay rating={order.review.rating} />
            <span className="text-xs text-gray-400">我的评价</span>
          </div>
          {order.review.comment && (
            <p className="mt-2 whitespace-pre-wrap leading-relaxed">{order.review.comment}</p>
          )}
        </div>
      )}

      {expanded && !order.canReview && !order.review && order.status !== "completed" && (
        <div className="border-t px-4 py-3 text-xs text-gray-500">
          订单完成后可评价学习伙伴
        </div>
      )}
    </div>
  );
}

export function ParentOrdersClient() {
  const [orders, setOrders] = useState<ParentOrderReviewRow[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/parent/orders", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "加载失败");
        setOrders([]);
        return;
      }
      setOrders(data.orders ?? []);
      setPendingCount(data.pendingReviewCount ?? 0);
      const firstPending = (data.orders as ParentOrderReviewRow[] | undefined)?.find(
        (o) => o.canReview
      );
      if (firstPending) setExpandedId(firstPending.id);
    } catch {
      setError("网络错误");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <ProfileFormSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
        {error}
        <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
          重试
        </Button>
      </div>
    );
  }

  const pending = orders.filter((o) => o.canReview);
  const others = orders.filter((o) => !o.canReview);

  if (!orders.length) {
    return (
      <div className="flex flex-col items-center rounded-2xl border bg-white py-16 text-center shadow-card">
        <Package className="h-12 w-12 text-gray-300" />
        <p className="mt-4 font-medium text-gray-600">暂无订单</p>
        <p className="mt-1 max-w-xs text-sm text-gray-400">
          通过平台客服完成付款并结课后会生成订单，届时可在此评价
        </p>
        <Link href="/messages" className="mt-6">
          <Button variant="boss">联系平台客服</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {pendingCount > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span className="font-medium">{pendingCount} 笔订单待评价</span>
          <span className="text-amber-700"> · 您的评价将展示在大学生主页，帮助其他家长参考</span>
        </div>
      )}

      {pending.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 px-1 text-sm font-semibold text-boss-dark">
            <Star className="h-4 w-4 text-amber-500" />
            待评价
          </h2>
          <div className="space-y-3">
            {pending.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                expanded={expandedId === order.id}
                onToggle={() =>
                  setExpandedId((id) => (id === order.id ? null : order.id))
                }
                onReviewed={() => void load()}
              />
            ))}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section>
          <h2 className="mb-3 px-1 text-sm font-semibold text-gray-500">全部订单</h2>
          <div className="space-y-3">
            {others.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                expanded={expandedId === order.id}
                onToggle={() =>
                  setExpandedId((id) => (id === order.id ? null : order.id))
                }
                onReviewed={() => void load()}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
