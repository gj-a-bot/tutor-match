"use client";

import { Button } from "@/components/ui/button";
import { wb } from "@/styles/admin/workbench";
import type { CsEscrowOrderRow } from "@/types/admin/cs-match";
import type { TrialUnsatisfiedOutcome } from "@/lib/platform/information-fee-policy";

type Props = {
  orders: CsEscrowOrderRow[];
  onSettle: (orderId: string) => void;
  onWithdraw: (orderId: string) => void;
  onTrialUnsatisfied?: (orderId: string, outcome: TrialUnsatisfiedOutcome) => void;
};

function trialOutcomeLabel(outcome: string | null | undefined): string {
  if (outcome === "replace") return "换人";
  if (outcome === "exit") return "退出";
  return "";
}

export function CsEscrowSettleList({
  orders,
  onSettle,
  onWithdraw,
  onTrialUnsatisfied,
}: Props) {
  if (!orders.length) {
    return <p className="text-sm text-gray-400">暂无托管订单</p>;
  }

  return (
    <div className={wb.orderList}>
      {orders.map((o) => {
        const canSettle = o.status !== "completed" && o.escrow_status === "held";
        const canWithdraw = o.status !== "completed" && !o.trial_unsatisfied_settled_at;
        const canTrialUnsatisfied =
          Boolean(onTrialUnsatisfied) &&
          !o.trial_unsatisfied_settled_at &&
          o.status !== "completed" &&
          (o.escrow_status === "held" || o.escrow_status === "pending");

        return (
          <div key={o.id} className={wb.orderRow}>
            <div>
              <p className="text-sm font-medium">
                ¥{Number(o.amount).toFixed(0)} · 抽佣 ¥{Number(o.platform_fee).toFixed(0)}
                {o.is_trial ? (
                  <span className="ml-1.5 text-xs font-normal text-amber-700">试课</span>
                ) : null}
              </p>
              <p className="text-xs text-gray-500">
                {o.status} / {o.escrow_status}
                {o.information_fee_amount
                  ? ` · 信息费 ¥${Number(o.information_fee_amount).toFixed(2)}`
                  : ""}
                {o.payment_confirmed_at ? " · 已收款" : ""}
                {o.settled_at ? " · 已结给学生" : ""}
                {o.trial_unsatisfied_settled_at
                  ? ` · 试课不满意·${trialOutcomeLabel(o.trial_outcome)}（平台 ¥${Number(o.trial_platform_retention ?? 0).toFixed(2)} / 退 ¥${Number(o.trial_parent_refund ?? 0).toFixed(2)}）`
                  : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canTrialUnsatisfied && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-amber-300 text-amber-800 hover:bg-amber-50"
                    onClick={() => onTrialUnsatisfied!(o.id, "replace")}
                  >
                    试课不满意·换人
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-orange-300 text-orange-800 hover:bg-orange-50"
                    onClick={() => onTrialUnsatisfied!(o.id, "exit")}
                  >
                    试课不满意·退出
                  </Button>
                </>
              )}
              {canSettle && (
                <Button size="sm" variant="outline" onClick={() => onSettle(o.id)}>
                  结给学生
                </Button>
              )}
              {canWithdraw && (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-50"
                  onClick={() => onWithdraw(o.id)}
                >
                  撤单
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
