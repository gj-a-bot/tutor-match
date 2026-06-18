"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/contexts/toast-context";
import { buildMatchDraft } from "@/lib/admin/cs-match-draft";
import type { CsEscrowOrderRow, CsMatchTicket } from "@/types/admin/cs-match";
import * as csApi from "@/services/admin/cs-collect-api";

export function useCsCollectWorkbench() {
  const { success, error: toastError } = useToast();
  const [tickets, setTickets] = useState<CsMatchTicket[]>([]);
  const [orders, setOrders] = useState<CsEscrowOrderRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null);
  const [editTicketId, setEditTicketId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await csApi.fetchCsWorkbench();
      setTickets(data.tickets);
      setOrders(data.orders);

      const next: Record<string, string> = {};
      for (const t of data.tickets) {
        const d = buildMatchDraft(t);
        next[`${t.id}:amount`] = d.amount;
        next[`${t.id}:schedule`] = d.schedule;
        next[`${t.id}:mode`] = d.mode;
        next[`${t.id}:lessons`] = d.lessons;
      }
      setDrafts((prev) => ({ ...next, ...prev }));
    } catch {
      setError("加载失败，请刷新");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const patchDraft = (ticketId: string, field: string, value: string) => {
    setDrafts((prev) => ({ ...prev, [`${ticketId}:${field}`]: value }));
  };

  const getDraft = (ticketId: string, field: string) =>
    drafts[`${ticketId}:${field}`] ?? "";

  const sendPayment = async (ticketId: string) => {
    const amount = getDraft(ticketId, "amount");
    if (!amount) {
      toastError("先填成交金额");
      return;
    }
    setBusyTicketId(ticketId);
    try {
      const r = await csApi.sendPaymentGuideToParent(ticketId, {
        amount: Number(amount),
        schedule: getDraft(ticketId, "schedule") || undefined,
        teachingMode: (getDraft(ticketId, "mode") || "both") as "online" | "offline" | "both",
        lessonCount: Number(getDraft(ticketId, "lessons") || 1),
      });
      success(r.alreadySent ? "之前已发过收款指引" : "已发给家长（含企微名片）");
      await reload();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "发送失败");
    }
    setBusyTicketId(null);
  };

  const confirmPaid = async (ticketId: string) => {
    if (!window.confirm("确认家长已付款？订单会进入进行中。")) return;
    setBusyTicketId(ticketId);
    try {
      const r = await csApi.confirmParentPaymentReceived(ticketId);
      const tail = r.orderId ? ` ${String(r.orderId).slice(0, 8)}…` : "";
      success(`已确认到账${tail}`);
      await reload();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "确认失败");
    }
    setBusyTicketId(null);
  };

  const confirmVip = async (ticketId: string) => {
    setBusyTicketId(ticketId);
    try {
      const r = await csApi.confirmVipMembershipPaid(ticketId);
      const d = r.expiresAt
        ? new Date(r.expiresAt).toLocaleDateString("zh-CN")
        : "一年后";
      success(`VIP 已开通，至 ${d}`);
      await reload();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "开通失败");
    }
    setBusyTicketId(null);
  };

  const deleteTicket = async (ticketId: string) => {
    if (!window.confirm("删掉这条异常撮合记录？聊天里的关联消息也会清掉。")) return;
    try {
      await csApi.deleteBadMatchTicket(ticketId);
      success("已删除");
      await reload();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "删除失败");
    }
  };

  const withdrawReq = async (requestId: string) => {
    if (!window.confirm("撤掉这条需求？前台列表会下架。")) return;
    try {
      await csApi.withdrawParentRequest(requestId);
      success("已撤单");
      await reload();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "撤单失败");
    }
  };

  const settleOrder = async (orderId: string) => {
    if (!window.confirm("确认大学生已完成，可以结算？")) return;
    try {
      await csApi.settleEscrowToTutor(orderId);
      success("已结算给学生");
      await reload();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "结算失败");
    }
  };

  const withdrawOrder = async (orderId: string) => {
    if (!window.confirm("撤销这笔托管订单？")) return;
    try {
      await csApi.withdrawEscrowOrder(orderId);
      success("已撤单");
      await reload();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "撤销失败");
    }
  };

  const trialUnsatisfiedSettle = async (
    orderId: string,
    outcome: "replace" | "exit"
  ) => {
    const confirmed = window.confirm(
      outcome === "replace"
        ? "确认试课不满意·换人？信息费不退还家长，赠送 1 次免费主动联系，需求将重新开放匹配。"
        : "确认试课不满意·退出？信息费 50% 补偿平台、50% 退还家长；普通家长此后不可再主动联系，仅可等待学生投递简历（VIP 不受限）。"
    );
    if (!confirmed) return;
    try {
      const r = await csApi.settleTrialUnsatisfiedOrder(orderId, outcome);
      const extra =
        outcome === "replace"
          ? r.replacementBonusGranted
            ? "，已赠送 1 次免费联系"
            : ""
          : r.proactiveContactFrozen
            ? "，已冻结普通家长主动联系"
            : "";
      success(
        `已办理${outcome === "replace" ? "换人" : "退出"}：平台保留 ¥${(r.platformRetention ?? 0).toFixed(2)}，退还家长 ¥${(r.parentRefund ?? 0).toFixed(2)}${extra}`
      );
      await reload();
    } catch (e) {
      toastError(e instanceof Error ? e.message : "结算失败");
    }
  };

  return {
    tickets,
    orders,
    loading,
    error,
    busyTicketId,
    editTicketId,
    setEditTicketId,
    patchDraft,
    getDraft,
    reload,
    sendPayment,
    confirmPaid,
    confirmVip,
    deleteTicket,
    withdrawReq,
    settleOrder,
    withdrawOrder,
    trialUnsatisfiedSettle,
  };
}
