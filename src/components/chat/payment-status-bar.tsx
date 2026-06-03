"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Box } from "@/components/ui/box";
import type { ManualPaymentStatus } from "@/types/platform";
import { isMembershipUpgradeConversation, VIP_MEMBERSHIP_PRICE } from "@/lib/platform/membership-upgrade";

const STATUS_HINT: Partial<Record<ManualPaymentStatus, string>> = {
  match_confirmed: "客服已确认学习安排，请等待收款码。",
  awaiting_payment: "请按客服发送的收款码线下付款，付款后点击「我已付款」。",
  payment_submitted: "已提交付款，请等待客服人工核实到账。",
  payment_confirmed: "款项已确认，订单已创建。",
};

interface PaymentStatusBarProps {
  chatId: string;
  isParent: boolean;
}

export function PaymentStatusBar({ chatId, isParent }: PaymentStatusBarProps) {
  const [status, setStatus] = useState<ManualPaymentStatus | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isMembership, setIsMembership] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/platform/conversation-status?chatId=${encodeURIComponent(chatId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (!data.conversation) return;
      setConversationId(data.conversation.id);
      setStatus(data.conversation.payment_status);
      setAmount(data.conversation.match_amount);
      setIsMembership(isMembershipUpgradeConversation(data.conversation));
    } catch {
      // ignore
    }
  }, [chatId]);

  useEffect(() => {
    if (isParent) load();
  }, [isParent, load]);

  const reportPaid = async () => {
    if (!conversationId) return;
    setSubmitting(true);
    setMessage("");
    try {
      const res = await fetch("/api/platform/payment-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "提交失败");
        return;
      }
      setMessage("已提交，请等待客服确认到账");
      await load();
    } catch {
      setMessage("网络错误");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isParent || !status || status === "none" || status === "payment_confirmed") {
    return null;
  }

  const hint = isMembership
    ? status === "payment_submitted"
      ? "已提交付款，请等待客服核实到账后自动开通 VIP。"
      : `请添加企业微信客服并完成 ¥${VIP_MEMBERSHIP_PRICE} 会员费付款，付款后点击「我已付款」。`
    : STATUS_HINT[status];

  return (
    <Box className="border-b bg-amber-50/80 px-4 py-3">
      <p className="text-sm font-medium text-amber-900">
        {isMembership ? "VIP 会员开通" : "人工收款流程"}
      </p>
      {amount != null && amount > 0 && (
        <p className="mt-1 text-xs text-amber-800">应付金额：¥{Number(amount).toFixed(2)}</p>
      )}
      {hint && <p className="mt-1 text-xs text-amber-700">{hint}</p>}
      {status === "awaiting_payment" && (
        <Button
          size="sm"
          variant="boss"
          className="mt-2"
          disabled={submitting}
          onClick={reportPaid}
        >
          {submitting ? "提交中…" : "我已付款"}
        </Button>
      )}
      {message && <p className="mt-2 text-xs text-[#00A35C]">{message}</p>}
    </Box>
  );
}
