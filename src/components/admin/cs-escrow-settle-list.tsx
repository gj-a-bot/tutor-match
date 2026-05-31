"use client";

import { Button } from "@/components/ui/button";
import { wb } from "@/styles/admin/workbench";
import type { CsEscrowOrderRow } from "@/types/admin/cs-match";

type Props = {
  orders: CsEscrowOrderRow[];
  onSettle: (orderId: string) => void;
  onWithdraw: (orderId: string) => void;
};

export function CsEscrowSettleList({ orders, onSettle, onWithdraw }: Props) {
  if (!orders.length) {
    return <p className="text-sm text-gray-400">暂无托管订单</p>;
  }

  return (
    <div className={wb.orderList}>
      {orders.map((o) => {
        const canSettle = o.status !== "completed" && o.escrow_status === "held";
        const canWithdraw = o.status !== "completed";

        return (
          <div key={o.id} className={wb.orderRow}>
            <div>
              <p className="text-sm font-medium">
                ¥{Number(o.amount).toFixed(0)} · 抽佣 ¥{Number(o.platform_fee).toFixed(0)}
              </p>
              <p className="text-xs text-gray-500">
                {o.status} / {o.escrow_status}
                {o.payment_confirmed_at ? " · 已收款" : ""}
                {o.settled_at ? " · 已结给学生" : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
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
