"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { wb } from "@/styles/admin/workbench";
import { PAYMENT_STATUS_ZH } from "@/lib/admin/cs-match-labels";
import { VIP_MEMBERSHIP_PRICE } from "@/lib/platform/membership-upgrade";
import type { CsMatchTicket } from "@/types/admin/cs-match";

type Props = {
  ticket: CsMatchTicket;
  busy: boolean;
  onConfirmVip: () => void;
};

export function CsVipOpenTicket({ ticket, busy, onConfirmVip }: Props) {
  const parent名 =
    ticket.profiles?.display_name || ticket.profiles?.email || "家长";
  const 可开通 =
    ticket.payment_status === "payment_submitted" ||
    ticket.payment_status === "awaiting_payment";

  return (
    <article className={wb.ticketVip}>
      <header className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{parent名}</span>
        <Badge className="bg-amber-100 text-amber-800">VIP 开通</Badge>
        <Badge>{PAYMENT_STATUS_ZH[ticket.payment_status]}</Badge>
        {ticket.chat_id && (
          <a href="/admin/support" className="text-xs text-[#00BE6E] hover:underline">
            去会话
          </a>
        )}
      </header>
      <p className="mt-2 text-sm text-gray-700">
        {ticket.summary ?? `年费 ¥${VIP_MEMBERSHIP_PRICE}`}
      </p>
      <p className="mt-1 text-xs text-gray-500">
        开通时系统已发过企微名片，核实到账后点下面按钮即可。
      </p>
      {可开通 && (
        <Button size="sm" className="mt-3" variant="boss" disabled={busy} onClick={onConfirmVip}>
          确认到账并开通 VIP
        </Button>
      )}
    </article>
  );
}
