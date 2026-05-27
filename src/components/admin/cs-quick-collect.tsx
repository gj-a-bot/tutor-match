"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ManualPaymentStatus } from "@/types/platform";

interface CsQuickCollectProps {
  conversationId: string;
  paymentStatus: ManualPaymentStatus | string;
  matchAmount: number | null;
  canSend: boolean;
  onDone?: () => void;
}

export function CsQuickCollect({
  conversationId,
  paymentStatus,
  matchAmount,
  canSend,
  onDone,
}: CsQuickCollectProps) {
  const [loading, setLoading] = useState<"send" | "confirm" | null>(null);
  const [hint, setHint] = useState("");

  const pay = paymentStatus as ManualPaymentStatus;
  const showSend =
    canSend &&
    (pay === "none" || pay === "match_confirmed" || pay === "awaiting_payment");
  const showConfirm =
    pay === "awaiting_payment" || pay === "payment_submitted";

  const sendGuide = async () => {
    setLoading("send");
    setHint("");
    try {
      const res = await fetch(
        `/api/admin/conversations/${conversationId}/send-payment-guide`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: matchAmount ?? undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setHint(data.error || "发送失败");
        return;
      }
      setHint(data.alreadySent ? "已发送过收款指引" : "已发送收款指引给家长");
      onDone?.();
    } catch {
      setHint("网络错误");
    } finally {
      setLoading(null);
    }
  };

  const confirmPaid = async () => {
    if (!window.confirm("确认家长已付款到账？将开通托管订单并开始上课。")) return;
    setLoading("confirm");
    setHint("");
    try {
      const res = await fetch(
        `/api/admin/conversations/${conversationId}/confirm-payment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentMethod: "wechat" }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setHint(data.error || "确认失败");
        return;
      }
      setHint("已确认到账，订单进行中");
      onDone?.();
    } catch {
      setHint("网络错误");
    } finally {
      setLoading(null);
    }
  };

  if (pay === "payment_confirmed") return null;

  return (
    <div className="shrink-0 border-b bg-white px-3 py-3">
      <div className="rounded-2xl border border-[#00BE6E]/25 bg-[#F6FFFB] p-3">
        <p className="text-sm font-semibold text-boss-dark">快捷收款</p>
        <p className="mt-1 text-xs text-gray-600">
          {matchAmount != null && matchAmount > 0
            ? `成交金额 ¥${matchAmount}`
            : "金额将从需求自动带入"}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {showSend && (
            <Button
              size="sm"
              variant="boss"
              disabled={loading != null}
              onClick={sendGuide}
            >
              {loading === "send" ? "发送中…" : "发送收款给家长"}
            </Button>
          )}
          {showConfirm && (
            <Button
              size="sm"
              variant="outline"
              className="border-[#00BE6E] text-[#00A35C]"
              disabled={loading != null}
              onClick={confirmPaid}
            >
              {loading === "confirm" ? "处理中…" : "确认家长已到账"}
            </Button>
          )}
        </div>
        {hint && <p className="mt-2 text-xs text-[#00A35C]">{hint}</p>}
      </div>
    </div>
  );
}
