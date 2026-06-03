"use client";

import { cn } from "@/lib/utils";
import { isMembershipUpgradeConversation, VIP_MEMBERSHIP_PRICE } from "@/lib/platform/membership-upgrade";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
} from "@/lib/support/cs-ui";
import type { ManualPaymentStatus } from "@/types/platform";

export type CsContextPayload = {
  conversation: {
    payment_status: ManualPaymentStatus | string;
    match_amount: number | null;
    match_schedule: string | null;
    match_lesson_count: number | null;
    match_teaching_mode: string | null;
    intent: string;
    summary: string | null;
  };
  request: {
    subject: string;
    grade: string;
    child_gender?: string | null;
    region: string | null;
    teaching_mode: string | null;
    budget_min: number | null;
    budget_max: number | null;
    hourly_rate: number | null;
    lesson_frequency_text: string | null;
    lesson_hours: number | null;
    start_date: string | null;
    end_date: string | null;
    expected_duration_text: string | null;
    detailed_address: string | null;
    estimated_total_price: number | null;
    lifecycle_status: string | null;
  } | null;
  order: {
    status: string;
    lesson_count: number | null;
    amount: number | null;
  } | null;
};

interface CsOrderContextCardProps {
  ctx: CsContextPayload | null;
  loading?: boolean;
}

function paymentBadgeClass(status: string): string {
  if (status === "payment_confirmed") return "bg-[#E8FFF3] text-[#009A59]";
  if (status === "awaiting_payment" || status === "payment_submitted")
    return "bg-amber-50 text-amber-700";
  if (status === "match_confirmed") return "bg-[#E0F7FA] text-[#00838F]";
  return "bg-gray-100 text-gray-600";
}

export function CsOrderContextCard({ ctx, loading }: CsOrderContextCardProps) {
  if (loading) {
    return (
      <div className="mx-3 mt-2 animate-pulse rounded-2xl border bg-white p-3 shadow-sm">
        <div className="h-4 w-24 rounded bg-gray-200" />
        <div className="mt-2 h-3 w-full rounded bg-gray-100" />
      </div>
    );
  }
  if (!ctx) return null;

  const conv = ctx.conversation;
  const req = ctx.request;
  const order = ctx.order;
  const payStatus = conv.payment_status as ManualPaymentStatus;
  const payLabel =
    PAYMENT_STATUS_LABEL[payStatus] ?? PAYMENT_STATUS_LABEL.none;
  const orderLabel = order?.status
    ? ORDER_STATUS_LABEL[order.status] ?? order.status
    : null;

  const rows: { label: string; value: string }[] = [];
  if (conv.match_lesson_count != null) {
    rows.push({ label: "课时", value: `${conv.match_lesson_count} 节` });
  } else if (order?.lesson_count != null) {
    rows.push({ label: "课时", value: `${order.lesson_count} 节` });
  }
  if (req?.expected_duration_text) {
    rows.push({ label: "周期", value: req.expected_duration_text });
  }
  if (req?.lesson_hours != null && Number(req.lesson_hours) > 0) {
    rows.push({ label: "每周", value: `${req.lesson_hours} 小时` });
  } else if (req?.lesson_frequency_text) {
    rows.push({ label: "频率", value: req.lesson_frequency_text });
  }
  if (req?.start_date && req?.end_date) {
    rows.push({ label: "周期", value: `${req.start_date} 至 ${req.end_date}` });
  }
  const location =
    req?.detailed_address || req?.region || conv.match_teaching_mode;
  if (location) rows.push({ label: "地点", value: String(location) });
  const budget =
    req?.budget_min != null || req?.budget_max != null
      ? `¥${req.budget_min ?? "?"}-${req.budget_max ?? "?"}/时`
      : req?.hourly_rate != null
        ? `¥${req.hourly_rate}/时`
        : conv.match_amount != null
          ? `¥${conv.match_amount}`
          : req?.estimated_total_price != null
            ? `约 ¥${req.estimated_total_price}`
            : null;
  if (budget) rows.push({ label: "预算", value: budget });

  if (isMembershipUpgradeConversation(conv)) {
    return (
      <div className="shrink-0 border-b bg-[#f5f6f8] px-3 py-2">
        <div className="rounded-2xl border border-amber-200/80 bg-white p-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-lg px-2 py-0.5 text-xs font-semibold",
                paymentBadgeClass(payStatus)
              )}
            >
              {payLabel}
            </span>
            <span className="text-sm font-semibold text-amber-900">VIP 会员开通</span>
          </div>
          <p className="mt-2 text-xs text-gray-700">
            会员费 ¥{conv.match_amount ?? VIP_MEMBERSHIP_PRICE}/年 · {conv.summary ?? "待家长付款"}
          </p>
        </div>
      </div>
    );
  }

  if (!req && rows.length === 0 && !orderLabel) return null;

  return (
    <div className="shrink-0 border-b bg-[#f5f6f8] px-3 py-2">
      <div className="rounded-2xl border border-[#00BE6E]/15 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-lg px-2 py-0.5 text-xs font-semibold",
              paymentBadgeClass(payStatus)
            )}
          >
            {payLabel}
          </span>
          {orderLabel && (
            <span className="rounded-lg bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
              订单：{orderLabel}
            </span>
          )}
          {req && (
            <span className="truncate text-sm font-semibold text-[#1a1a1a]">
              {req.subject} · {req.grade}
              {req.child_gender ? ` · ${req.child_gender}` : ""}
            </span>
          )}
        </div>
        {rows.length > 0 && (
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4">
            {rows.map((r) => (
              <div key={r.label} className="min-w-0">
                <p className="text-[10px] text-gray-400">{r.label}</p>
                <p className="truncate text-xs font-medium text-gray-800">{r.value}</p>
              </div>
            ))}
          </div>
        )}
        {conv.summary && (
          <p className="mt-2 line-clamp-2 text-[11px] text-gray-500">{conv.summary}</p>
        )}
      </div>
    </div>
  );
}
