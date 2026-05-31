"use client";

import { useState } from "react";
import * as csApi from "@/services/admin/cs-collect-api";
import type { ManualPaymentStatus } from "@/types/platform";

export function useCsDeskCollect(
  ticketId: string,
  paymentStatus: ManualPaymentStatus | string,
  matchAmount: number | null,
  onDone?: () => void
) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");

  const pay = paymentStatus as ManualPaymentStatus;

  const sendPayment = async () => {
    setBusy(true);
    setHint("");
    try {
      const r = await csApi.sendPaymentGuideToParent(ticketId, {
        amount: matchAmount ?? 0,
      });
      if (!matchAmount) {
        setHint("未带出金额，请到「撮合收款」页改价");
        return;
      }
      setHint(r.alreadySent ? "已发过收款" : "已发送");
      onDone?.();
    } catch (e) {
      setHint(e instanceof Error ? e.message : "失败");
    }
    setBusy(false);
  };

  const confirmPaid = async () => {
    if (!window.confirm("确认家长已付款？")) return;
    setBusy(true);
    setHint("");
    try {
      await csApi.confirmParentPaymentReceived(ticketId);
      setHint("已确认到账");
      onDone?.();
    } catch (e) {
      setHint(e instanceof Error ? e.message : "失败");
    }
    setBusy(false);
  };

  return { pay, busy, hint, sendPayment, confirmPaid };
}
