"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { wb } from "@/styles/admin/workbench";
import type { ManualPaymentStatus } from "@/types/platform";

type Props = {
  paymentStatus: ManualPaymentStatus;
  busy: boolean;
  editing: boolean;
  amount: string;
  schedule: string;
  onToggleEdit: () => void;
  onAmount: (v: string) => void;
  onSchedule: (v: string) => void;
  onSendPayment: () => void;
  onConfirmPaid: () => void;
};

export function CsMatchCollectBar({
  paymentStatus,
  busy,
  editing,
  amount,
  schedule,
  onToggleEdit,
  onAmount,
  onSchedule,
  onSendPayment,
  onConfirmPaid,
}: Props) {
  if (paymentStatus === "payment_confirmed") return null;

  const canSend =
    paymentStatus === "none" ||
    paymentStatus === "match_confirmed" ||
    paymentStatus === "awaiting_payment";
  const wait家长付款 =
    paymentStatus === "awaiting_payment" || paymentStatus === "payment_submitted";

  return (
    <div className={wb.collectBar}>
      <div className="flex flex-wrap gap-2">
        {canSend && (
          <Button size="sm" variant="boss" disabled={busy} onClick={onSendPayment}>
            {busy
              ? "处理中…"
              : paymentStatus === "awaiting_payment"
                ? "再发一次收款"
                : "发收款给家长"}
          </Button>
        )}
        {wait家长付款 && (
          <Button
            size="sm"
            variant="outline"
            className="border-[#00BE6E] text-[#00A35C]"
            disabled={busy}
            onClick={onConfirmPaid}
          >
            家长已付款
          </Button>
        )}
      </div>

      <button type="button" className="mt-2 text-xs text-gray-500 underline" onClick={onToggleEdit}>
        {editing ? "收起" : "改金额或上课时间"}
      </button>

      {editing && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Input
            type="number"
            placeholder="成交金额"
            value={amount}
            onChange={(e) => onAmount(e.target.value)}
          />
          <Input
            placeholder="上课时间"
            value={schedule}
            onChange={(e) => onSchedule(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}

type DeskToolbarProps = {
  paymentStatus: ManualPaymentStatus | string;
  matchAmount: number | null;
  canOperate: boolean;
  busy: boolean;
  hint: string;
  onSend: () => void;
  onConfirm: () => void;
};

export function CsDeskCollectToolbar({
  paymentStatus,
  matchAmount,
  canOperate,
  busy,
  hint,
  onSend,
  onConfirm,
}: DeskToolbarProps) {
  const pay = paymentStatus as ManualPaymentStatus;
  if (pay === "payment_confirmed") return null;

  const showSend = canOperate && pay !== "payment_submitted";
  const showConfirm = pay === "awaiting_payment" || pay === "payment_submitted";

  return (
    <div className={wb.toolbarSticky}>
      <div className={wb.toolbarInner}>
        <p className="text-sm font-semibold text-boss-dark">收款</p>
        <p className="mt-1 text-xs text-gray-600">
          {matchAmount != null && matchAmount > 0 ? `¥${matchAmount}` : "金额从需求带出"}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {showSend && (
            <Button size="sm" variant="boss" disabled={busy} onClick={onSend}>
              {busy ? "…" : "发收款"}
            </Button>
          )}
          {showConfirm && (
            <Button
              size="sm"
              variant="outline"
              className="border-[#00BE6E] text-[#00A35C]"
              disabled={busy}
              onClick={onConfirm}
            >
              确认到账
            </Button>
          )}
        </div>
        {hint ? <p className="mt-2 text-xs text-[#00A35C]">{hint}</p> : null}
      </div>
    </div>
  );
}
