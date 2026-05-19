"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import type { ManualPaymentStatus } from "@/types/platform";

const PAYMENT_LABELS: Record<ManualPaymentStatus, string> = {
  none: "待确认",
  match_confirmed: "已确认撮合",
  awaiting_payment: "待付款",
  payment_submitted: "待核实到账",
  payment_confirmed: "已到账",
};

interface ConversationRow {
  id: string;
  user_id: string;
  intent: string;
  status: string;
  payment_status: ManualPaymentStatus;
  match_amount: number | null;
  match_schedule: string | null;
  matched_tutor_id: string | null;
  related_tutor_id: string | null;
  chat_id: string | null;
  order_id: string | null;
  summary: string | null;
  profiles?: { display_name: string | null; email: string | null };
}

interface OrderRow {
  id: string;
  parent_id: string;
  tutor_id: string;
  amount: number;
  platform_fee: number;
  tutor_income: number;
  status: string;
  escrow_status: string;
  payment_confirmed_at: string | null;
  settled_at: string | null;
}

export function PlatformOpsPanel() {
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matchForm, setMatchForm] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [cRes, oRes] = await Promise.all([
        fetch("/api/admin/conversations"),
        fetch("/api/admin/orders"),
      ]);
      if (!cRes.ok || !oRes.ok) {
        setError("加载失败");
        setLoading(false);
        return;
      }
      const cData = await cRes.json();
      const oData = await oRes.json();
      setConversations(cData.conversations ?? []);
      setOrders(oData.orders ?? []);
    } catch {
      setError("加载失败");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmMatch = async (convId: string) => {
    const tutorId = matchForm[`tutor-${convId}`];
    const amount = matchForm[`amount-${convId}`];
    const schedule = matchForm[`schedule-${convId}`];
    const teachingMode = matchForm[`mode-${convId}`] || "both";

    if (!tutorId || !amount || !schedule) {
      alert("请填写学习伙伴 ID、金额、时间安排");
      return;
    }

    const res = await fetch(`/api/admin/conversations/${convId}/confirm-match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tutorId,
        amount: Number(amount),
        schedule,
        teachingMode,
        lessonCount: Number(matchForm[`lessons-${convId}`] || 1),
        notes: matchForm[`notes-${convId}`],
      }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "操作失败");
      return;
    }
    load();
  };

  const sendPayment = async (convId: string) => {
    const res = await fetch(`/api/admin/conversations/${convId}/request-payment`, {
      method: "POST",
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "发送失败");
      return;
    }
    load();
  };

  const confirmPayment = async (convId: string) => {
    const res = await fetch(`/api/admin/conversations/${convId}/confirm-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentMethod: matchForm[`paymethod-${convId}`] || "offline",
        paymentReference: matchForm[`payref-${convId}`],
        adminNote: matchForm[`paynote-${convId}`],
      }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "确认失败");
      return;
    }
    const d = await res.json();
    alert(`已确认到账，订单号：${d.orderId}`);
    load();
  };

  const settleOrder = async (orderId: string) => {
    if (!confirm("确认学习伙伴已完成任务，向学生结算？")) return;
    const res = await fetch(`/api/admin/orders/${orderId}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminNote: "人工结算" }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "结算失败");
      return;
    }
    load();
  };

  if (loading) {
    return <p className="text-sm text-gray-500">加载平台操作中…</p>;
  }

  if (error) {
    return <p className="text-sm text-red-500">{error}</p>;
  }

  return (
    <Box className="space-y-8">
      <Box>
        <h3 className="mb-3 font-semibold text-boss-dark">客服撮合 · 人工收款</h3>
        <p className="mb-4 text-xs text-gray-500">
          流程：确认撮合信息 → 发送收款码 → 家长线下付款 → 人工确认到账 → 创建托管订单
        </p>
        {conversations.length === 0 ? (
          <p className="text-sm text-gray-400">暂无待处理客服会话</p>
        ) : (
          <Box className="space-y-4">
            {conversations.map((c) => (
              <Box key={c.id} className="rounded-xl border bg-white p-4 shadow-card">
                <Box className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">
                    {c.profiles?.display_name || c.profiles?.email || c.user_id.slice(0, 8)}
                  </span>
                  <Badge variant="outline">{c.intent}</Badge>
                  <Badge>
                    {PAYMENT_LABELS[c.payment_status] ?? c.payment_status}
                  </Badge>
                  {c.chat_id && (
                    <a
                      href={`/messages?chat=${c.chat_id}`}
                      className="text-xs text-[#00A35C] hover:underline"
                    >
                      打开会话
                    </a>
                  )}
                </Box>
                {c.summary && (
                  <p className="mt-2 text-sm text-gray-600">{c.summary}</p>
                )}

                <Box className="mt-3 grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="学习伙伴 user_id"
                    value={matchForm[`tutor-${c.id}`] ?? c.matched_tutor_id ?? c.related_tutor_id ?? ""}
                    onChange={(e) =>
                      setMatchForm((f) => ({ ...f, [`tutor-${c.id}`]: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="金额（元）"
                    type="number"
                    value={matchForm[`amount-${c.id}`] ?? String(c.match_amount ?? "")}
                    onChange={(e) =>
                      setMatchForm((f) => ({ ...f, [`amount-${c.id}`]: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="上课时间"
                    value={matchForm[`schedule-${c.id}`] ?? c.match_schedule ?? ""}
                    onChange={(e) =>
                      setMatchForm((f) => ({ ...f, [`schedule-${c.id}`]: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="课时数"
                    type="number"
                    value={matchForm[`lessons-${c.id}`] ?? "1"}
                    onChange={(e) =>
                      setMatchForm((f) => ({ ...f, [`lessons-${c.id}`]: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="online / offline / both"
                    value={matchForm[`mode-${c.id}`] ?? "both"}
                    onChange={(e) =>
                      setMatchForm((f) => ({ ...f, [`mode-${c.id}`]: e.target.value }))
                    }
                  />
                  <Input
                    placeholder="备注"
                    value={matchForm[`notes-${c.id}`] ?? ""}
                    onChange={(e) =>
                      setMatchForm((f) => ({ ...f, [`notes-${c.id}`]: e.target.value }))
                    }
                  />
                </Box>

                <Box className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => confirmMatch(c.id)}>
                    1. 确认撮合
                  </Button>
                  <Button size="sm" variant="boss" onClick={() => sendPayment(c.id)}>
                    2. 发送收款码
                  </Button>
                </Box>

                {(c.payment_status === "payment_submitted" ||
                  c.payment_status === "awaiting_payment") && (
                  <Box className="mt-3 border-t pt-3">
                    <p className="mb-2 text-xs font-medium text-gray-600">3. 人工确认到账</p>
                    <Box className="grid gap-2 sm:grid-cols-2">
                      <Input
                        placeholder="付款方式 wechat/alipay"
                        value={matchForm[`paymethod-${c.id}`] ?? "wechat"}
                        onChange={(e) =>
                          setMatchForm((f) => ({
                            ...f,
                            [`paymethod-${c.id}`]: e.target.value,
                          }))
                        }
                      />
                      <Input
                        placeholder="转账备注/单号"
                        value={matchForm[`payref-${c.id}`] ?? ""}
                        onChange={(e) =>
                          setMatchForm((f) => ({ ...f, [`payref-${c.id}`]: e.target.value }))
                        }
                      />
                    </Box>
                    <Button
                      size="sm"
                      className="mt-2"
                      variant="boss"
                      onClick={() => confirmPayment(c.id)}
                    >
                      确认到账并创建订单
                    </Button>
                  </Box>
                )}
              </Box>
            ))}
          </Box>
        )}
      </Box>

      <Box>
        <h3 className="mb-3 font-semibold text-boss-dark">托管订单 · 人工结算</h3>
        {orders.length === 0 ? (
          <p className="text-sm text-gray-400">暂无订单</p>
        ) : (
          <Box className="divide-y rounded-xl border bg-white">
            {orders.map((o) => (
              <Box key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <Box>
                  <p className="text-sm font-medium">
                    ¥{Number(o.amount).toFixed(0)} · 平台抽佣 ¥{Number(o.platform_fee).toFixed(0)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {o.status} / 托管 {o.escrow_status}
                    {o.payment_confirmed_at && " · 已确认收款"}
                    {o.settled_at && " · 已结算"}
                  </p>
                </Box>
                {o.status !== "completed" && o.escrow_status === "held" && (
                  <Button size="sm" variant="outline" onClick={() => settleOrder(o.id)}>
                    确认结算给学生
                  </Button>
                )}
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
