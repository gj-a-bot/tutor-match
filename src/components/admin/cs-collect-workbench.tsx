"use client";

import { isMembershipUpgradeConversation } from "@/lib/platform/membership-upgrade";
import { wb } from "@/styles/admin/workbench";
import { useCsCollectWorkbench } from "@/hooks/admin/use-cs-collect-workbench";
import { CsMatchTicketCard } from "@/components/admin/cs-match-ticket-card";
import { CsVipOpenTicket } from "@/components/admin/cs-vip-open-ticket";
import { CsEscrowSettleList } from "@/components/admin/cs-escrow-settle-list";

export function CsCollectWorkbench() {
  const wbState = useCsCollectWorkbench();

  if (wbState.loading) {
    return <p className="text-sm text-gray-500">加载撮合单…</p>;
  }
  if (wbState.error) {
    return <p className="text-sm text-red-500">{wbState.error}</p>;
  }

  return (
    <div className={wb.section}>
      <section>
        <h3 className={wb.sectionTitle}>撮合收款</h3>
        <p className={wb.hint}>
          家长接受投递后金额会自动带出。一般就两步：发收款 → 家长付款后点「家长已付款」。
        </p>

        {!wbState.tickets.length ? (
          <p className="text-sm text-gray-400">没有待处理会话</p>
        ) : (
          <div className="space-y-4">
            {wbState.tickets.map((ticket) => {
              if (isMembershipUpgradeConversation(ticket)) {
                return (
                  <CsVipOpenTicket
                    key={ticket.id}
                    ticket={ticket}
                    busy={wbState.busyTicketId === ticket.id}
                    onConfirmVip={() => wbState.confirmVip(ticket.id)}
                  />
                );
              }

              const editing = wbState.editTicketId === ticket.id;
              return (
                <CsMatchTicketCard
                  key={ticket.id}
                  ticket={ticket}
                  busy={wbState.busyTicketId === ticket.id}
                  editing={editing}
                  amount={wbState.getDraft(ticket.id, "amount")}
                  schedule={wbState.getDraft(ticket.id, "schedule")}
                  onToggleEdit={() =>
                    wbState.setEditTicketId(editing ? null : ticket.id)
                  }
                  onAmount={(v) => wbState.patchDraft(ticket.id, "amount", v)}
                  onSchedule={(v) => wbState.patchDraft(ticket.id, "schedule", v)}
                  onSendPayment={() => wbState.sendPayment(ticket.id)}
                  onConfirmPaid={() => wbState.confirmPaid(ticket.id)}
                  onDeleteTicket={() => wbState.deleteTicket(ticket.id)}
                  onWithdrawRequest={wbState.withdrawReq}
                />
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h3 className={wb.sectionTitle}>托管结算</h3>
        <CsEscrowSettleList
          orders={wbState.orders}
          onSettle={wbState.settleOrder}
          onWithdraw={wbState.withdrawOrder}
          onTrialUnsatisfied={wbState.trialUnsatisfiedSettle}
        />
      </section>
    </div>
  );
}
