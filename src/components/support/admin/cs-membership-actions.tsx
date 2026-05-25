"use client";

import { useState } from "react";
import { Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VIP_MEMBERSHIP_PRICE } from "@/lib/platform/membership-upgrade";
import type { ManualPaymentStatus } from "@/types/platform";

interface CsMembershipActionsProps {
  conversationId: string;
  paymentStatus: ManualPaymentStatus | string;
  onConfirmed?: () => void;
}

export function CsMembershipActions({
  conversationId,
  paymentStatus,
  onConfirmed,
}: CsMembershipActionsProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const canConfirm =
    paymentStatus === "payment_submitted" || paymentStatus === "awaiting_payment";

  const confirm = async () => {
    if (!canConfirm) return;
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch(
        `/api/admin/conversations/${conversationId}/confirm-membership`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }
      );
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "确认失败");
        return;
      }
      setMessage("已开通 VIP，有效期 1 年");
      onConfirmed?.();
    } catch {
      setMessage("网络错误");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="shrink-0 border-b bg-amber-50/90 px-3 py-3">
      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-white p-3 shadow-sm">
        <Crown className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-amber-900">VIP 会员开通</p>
          <p className="mt-1 text-xs text-amber-800">
            应付 ¥{VIP_MEMBERSHIP_PRICE}/年 · 家长添加企业微信并完成线下付款后，请核实到账并开通会员。
          </p>
          {canConfirm ? (
            <Button
              size="sm"
              variant="boss"
              className="mt-2"
              disabled={loading}
              onClick={confirm}
            >
              {loading ? "处理中…" : "确认会员费到账并开通 VIP"}
            </Button>
          ) : (
            <p className="mt-2 text-xs text-gray-500">等待家长付款或提交「我已付款」</p>
          )}
          {message && (
            <p className="mt-2 text-xs text-[#00A35C]">{message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
