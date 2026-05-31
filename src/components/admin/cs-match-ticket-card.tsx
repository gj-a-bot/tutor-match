"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { wb } from "@/styles/admin/workbench";
import { PAYMENT_STATUS_ZH, REQUEST_LIFECYCLE_ZH } from "@/lib/admin/cs-match-labels";
import { CsMatchCollectBar } from "@/components/admin/cs-match-collect-bar";
import type { CsMatchTicket } from "@/types/admin/cs-match";

type Props = {
  ticket: CsMatchTicket;
  busy: boolean;
  editing: boolean;
  amount: string;
  schedule: string;
  onToggleEdit: () => void;
  onAmount: (v: string) => void;
  onSchedule: (v: string) => void;
  onSendPayment: () => void;
  onConfirmPaid: () => void;
  onDeleteTicket: () => void;
  onWithdrawRequest: (requestId: string) => void;
};

function resolveTutorId(ticket: CsMatchTicket) {
  return ticket.matched_tutor_id ?? ticket.related_tutor_id;
}

export function CsMatchTicketCard({
  ticket,
  busy,
  editing,
  amount,
  schedule,
  onToggleEdit,
  onAmount,
  onSchedule,
  onSendPayment,
  onConfirmPaid,
  onDeleteTicket,
  onWithdrawRequest,
}: Props) {
  const tutor = ticket.tutor_profile;
  const req = ticket.related_request;
  const tutorUserId = resolveTutorId(ticket);
  const isSelfContact = Boolean(tutorUserId && tutorUserId === ticket.user_id);
  const hasTutor = Boolean(tutorUserId) && !isSelfContact;
  const parentName =
    ticket.profiles?.display_name || ticket.profiles?.email || "家长";

  return (
    <article className={wb.ticket}>
      <header className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{parentName}</span>
        <Badge variant="outline">{ticket.intent}</Badge>
        <Badge>{PAYMENT_STATUS_ZH[ticket.payment_status]}</Badge>
        {ticket.order_id && (
          <Badge className="border-amber-200 bg-amber-50 text-amber-800">预订单</Badge>
        )}
        {ticket.chat_id && (
          <a href="/admin/support" className="text-xs text-[#00BE6E] hover:underline">
            去会话
          </a>
        )}
      </header>

      {ticket.summary && <p className="mt-2 text-sm text-gray-600">{ticket.summary}</p>}
      {ticket.order_id && (
        <p className="mt-1 text-xs text-amber-800">
          订单 {ticket.order_id.slice(0, 8)}…（待收款确认）
        </p>
      )}

      <div className={wb.metaGrid}>
        <div className={wb.blockParent}>
          <p className="text-xs text-gray-500">家长</p>
          <p className="mt-0.5 text-sm font-semibold">{parentName}</p>
        </div>

        {tutor ? (
          <div className={wb.block}>
            <p className="text-xs text-gray-500">大学生</p>
            <p className="mt-0.5 font-semibold">
              {tutor.name} · {tutor.school}
            </p>
            {tutor.major && <p className="text-xs text-gray-500">{tutor.major}</p>}
            <p className="mt-1 text-sm text-[#00BE6E]">¥{tutor.hourly_rate}/时</p>
            <p className="mt-1 text-[10px] text-gray-400">
              {tutor.subjects?.join("、") || "—"}
            </p>
          </div>
        ) : isSelfContact ? (
          <div className={wb.danger}>
            家长账号和大学生是同一人，这条作废，删掉后让家长重新走投递。
          </div>
        ) : (
          <div className={wb.warn}>
            {ticket.related_application_id
              ? "已接受投递但没挂上人，刷新一下；还不行就删了重来。"
              : "没挂上大学生，让家长从简历页联系或先接受投递。"}
          </div>
        )}

        {req && (
          <div className={wb.block}>
            <p className="text-xs text-gray-500">需求</p>
            <p className="mt-0.5 text-sm font-medium">
              {req.subject} · {req.grade} · {req.region}
            </p>
            {req.lifecycle_status && (
              <Badge variant="gray" className="mt-1">
                {REQUEST_LIFECYCLE_ZH[req.lifecycle_status] ?? req.lifecycle_status}
              </Badge>
            )}
            {req.assigned_tutor_user_id && (
              <p className="mt-1 text-xs text-[#00A35C]">已接投递，可直接收款</p>
            )}
            {req.admin_withdrawn_at ? (
              <Badge variant="gray" className="mt-2">
                已下架
              </Badge>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="mt-2 border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => onWithdrawRequest(req.id)}
              >
                下架需求
              </Button>
            )}
            {req.estimated_total_price != null && (
              <p className="mt-1 text-xs text-gray-500">
                总价约 ¥{req.estimated_total_price}
                {req.tutor_expected_income != null &&
                  `，学生到手 ¥${req.tutor_expected_income}`}
              </p>
            )}
          </div>
        )}
      </div>

      {hasTutor && !isSelfContact && (
        <CsMatchCollectBar
          paymentStatus={ticket.payment_status}
          busy={busy}
          editing={editing}
          amount={amount}
          schedule={schedule}
          onToggleEdit={onToggleEdit}
          onAmount={onAmount}
          onSchedule={onSchedule}
          onSendPayment={onSendPayment}
          onConfirmPaid={onConfirmPaid}
        />
      )}

      {(isSelfContact || !hasTutor) && !ticket.order_id && (
        <Button
          size="sm"
          variant="outline"
          className="mt-2 border-red-200 text-red-600 hover:bg-red-50"
          onClick={onDeleteTicket}
        >
          删除这条
        </Button>
      )}
    </article>
  );
}
