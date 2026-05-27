"use client";

import { CsDeskCollectToolbar } from "@/components/admin/cs-match-collect-bar";
import { useCsDeskCollect } from "@/hooks/admin/use-cs-desk-collect";

type Props = {
  ticketId: string;
  paymentStatus: string;
  matchAmount: number | null;
  canOperate: boolean;
  onDone?: () => void;
};

export function CsDeskCollectStrip({
  ticketId,
  paymentStatus,
  matchAmount,
  canOperate,
  onDone,
}: Props) {
  const { pay, busy, hint, sendPayment, confirmPaid } = useCsDeskCollect(
    ticketId,
    paymentStatus,
    matchAmount,
    onDone
  );

  return (
    <CsDeskCollectToolbar
      paymentStatus={pay}
      matchAmount={matchAmount}
      canOperate={canOperate}
      busy={busy}
      hint={hint}
      onSend={sendPayment}
      onConfirm={confirmPaid}
    />
  );
}
