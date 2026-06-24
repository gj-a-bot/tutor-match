"use client";

import Link from "next/link";
import { ClipboardList, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TutorPrepAccessReason } from "@/lib/ai/tutor-prep-access";

interface XiaoYouPrepBlockedProps {
  reason?: TutorPrepAccessReason;
  message?: string;
}

export function XiaoYouPrepBlocked({ reason, message }: XiaoYouPrepBlockedProps) {
  const isSettled = reason === "order_settled";

  return (
    <div className="rounded-2xl border bg-white p-6 text-center shadow-sm">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100">
        <Sparkles className="h-6 w-6 text-gray-400" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-gray-900">
        {isSettled ? "本单备课已结束" : "接单后可使用小优"}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-600">
        {message ??
          (isSettled
            ? "上一单已结课并完成结算，接到新订单后可再次使用小优备课。"
            : "小优备课需在平台正式接单后使用。")}
      </p>
      <Link href="/requests" className="mt-6 inline-block">
        <Button variant="boss" className="min-h-[48px] rounded-xl px-8">
          <ClipboardList className="mr-2 h-4 w-4" />
          浏览学习需求
        </Button>
      </Link>
    </div>
  );
}

export function XiaoYouPrepActiveBanner({
  subject,
  grade,
}: {
  subject?: string;
  grade?: string;
}) {
  if (!subject && !grade) return null;

  return (
    <div className="mb-4 rounded-xl border border-[#00BE6E]/25 bg-[#E8FFF3]/60 px-4 py-3 text-sm text-[#007A47]">
      <span className="font-medium">当前订单</span>
      <span className="mx-1">·</span>
      {[grade, subject].filter(Boolean).join(" · ")}
      <span className="mt-1 block text-xs text-[#00A35C]/90">
        结课并完成结算后，小优备课将自动暂停至下一单
      </span>
    </div>
  );
}
