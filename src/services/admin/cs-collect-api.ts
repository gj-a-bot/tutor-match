import type { CsEscrowOrderRow, CsMatchTicket } from "@/types/admin/cs-match";
import type { TeachingMode } from "@/types/database";

async function parseErr(res: Response) {
  const data = await res.json().catch(() => ({}));
  return (data as { error?: string }).error ?? "操作失败";
}

export async function fetchCsWorkbench() {
  const [cRes, oRes] = await Promise.all([
    fetch("/api/admin/conversations"),
    fetch("/api/admin/orders"),
  ]);
  if (!cRes.ok || !oRes.ok) throw new Error("加载失败");

  const cData = await cRes.json();
  const oData = await oRes.json();
  return {
    tickets: (cData.conversations ?? []) as CsMatchTicket[],
    orders: (oData.orders ?? []) as CsEscrowOrderRow[],
  };
}

export async function sendPaymentGuideToParent(
  ticketId: string,
  payload: {
    amount: number;
    schedule?: string;
    teachingMode?: TeachingMode;
    lessonCount?: number;
  }
) {
  const res = await fetch(`/api/admin/conversations/${ticketId}/send-payment-guide`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseErr(res));
  return res.json() as Promise<{ alreadySent?: boolean }>;
}

export async function confirmParentPaymentReceived(ticketId: string) {
  const res = await fetch(`/api/admin/conversations/${ticketId}/confirm-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentMethod: "wechat" }),
  });
  if (!res.ok) throw new Error(await parseErr(res));
  return res.json() as Promise<{ orderId?: string }>;
}

export async function confirmVipMembershipPaid(ticketId: string) {
  const res = await fetch(`/api/admin/conversations/${ticketId}/confirm-membership`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  if (!res.ok) throw new Error(await parseErr(res));
  return res.json() as Promise<{ expiresAt?: string }>;
}

export async function deleteBadMatchTicket(ticketId: string) {
  const res = await fetch(`/api/admin/conversations/${ticketId}`, { method: "DELETE" });
  if (!res.ok) throw new Error(await parseErr(res));
}

export async function withdrawParentRequest(requestId: string) {
  const res = await fetch(`/api/admin/requests/${requestId}/withdraw`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note: "客服工作台撤单" }),
  });
  if (!res.ok) throw new Error(await parseErr(res));
}

export async function settleEscrowToTutor(orderId: string) {
  const res = await fetch(`/api/admin/orders/${orderId}/settle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ adminNote: "人工结算" }),
  });
  if (!res.ok) throw new Error(await parseErr(res));
}

export async function settleTrialUnsatisfiedOrder(
  orderId: string,
  outcome: "replace" | "exit"
) {
  const note =
    outcome === "replace"
      ? "试课不满意·换人：信息费不退还，赠送 1 次免费主动联系"
      : "试课不满意·退出：信息费 50% 平台补偿、50% 退还家长";
  const res = await fetch(`/api/admin/orders/${orderId}/trial-unsatisfied`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note, outcome }),
  });
  if (!res.ok) throw new Error(await parseErr(res));
  return res.json() as Promise<{
    outcome?: "replace" | "exit";
    platformRetention?: number;
    parentRefund?: number;
    replacementBonusGranted?: boolean;
    proactiveContactFrozen?: boolean;
  }>;
}

export async function withdrawEscrowOrder(orderId: string) {
  const res = await fetch(`/api/admin/orders/${orderId}/withdraw`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note: "客服工作台撤单", withdrawRequest: true }),
  });
  if (!res.ok) throw new Error(await parseErr(res));
}
