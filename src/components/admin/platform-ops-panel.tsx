"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { KefuCardDialog } from "@/components/admin/kefu-card-dialog";
import type { ManualPaymentStatus } from "@/types/platform";
import {
  isMembershipUpgradeConversation,
  VIP_MEMBERSHIP_PRICE,
} from "@/lib/platform/membership-upgrade";

const PAYMENT_LABELS: Record<ManualPaymentStatus, string> = {
  none: "待确认",
  match_confirmed: "已确认撮合",
  awaiting_payment: "待付款",
  payment_submitted: "待核实到账",
  payment_confirmed: "已到账",
};

interface TutorProfileSnippet {
  id: string;
  user_id: string;
  name: string;
  school: string;
  major: string | null;
  subjects: string[];
  hourly_rate: number;
  current_status?: string | null;
  active_order_count?: number | null;
  max_concurrent_orders?: number | null;
}

interface RequestSnippet {
  id: string;
  subject: string;
  grade: string;
  region: string;
  budget_min: number | null;
  budget_max: number | null;
  estimated_total_price?: number | null;
  platform_service_fee?: number | null;
  tutor_expected_income?: number | null;
  lesson_frequency?: number | null;
  lesson_hours?: number | null;
  expected_duration?: string | null;
  schedule: string | null;
  teaching_mode: string;
  lifecycle_status?: string | null;
  assigned_tutor_user_id?: string | null;
  admin_withdrawn_at?: string | null;
}

const LIFECYCLE_LABELS: Record<string, string> = {
  open: "可接单",
  matching: "客服匹配中",
  assigned: "已派遣",
  in_progress: "上课中",
  completed: "已完成",
  cancelled: "已取消",
};

interface ConversationRow {
  id: string;
  user_id: string;
  intent: string;
  status: string;
  payment_status: ManualPaymentStatus;
  match_amount: number | null;
  match_schedule: string | null;
  match_lesson_count: number | null;
  match_teaching_mode: string | null;
  matched_tutor_id: string | null;
  related_tutor_id: string | null;
  related_request_id: string | null;
  chat_id: string | null;
  order_id: string | null;
  summary: string | null;
  profiles?: { display_name: string | null; email: string | null };
  tutor_profile?: TutorProfileSnippet | null;
  related_request?: RequestSnippet | null;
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

function defaultAmount(c: ConversationRow): string {
  if (c.match_amount != null) return String(c.match_amount);
  const req = c.related_request;
  if (req?.estimated_total_price != null) return String(req.estimated_total_price);
  if (req?.budget_max != null) return String(req.budget_max);
  if (req?.budget_min != null) return String(req.budget_min);
  if (c.tutor_profile?.hourly_rate != null) return String(c.tutor_profile.hourly_rate);
  return "";
}

function defaultSchedule(c: ConversationRow): string {
  if (c.match_schedule) return c.match_schedule;
  return c.related_request?.schedule ?? "";
}

function defaultMode(c: ConversationRow): string {
  return c.match_teaching_mode ?? c.related_request?.teaching_mode ?? "both";
}

export function PlatformOpsPanel() {
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matchForm, setMatchForm] = useState<Record<string, string>>({});
  const [kefuDialogConvId, setKefuDialogConvId] = useState<string | null>(null);
  const [sendingKefu, setSendingKefu] = useState(false);

  const removeConversation = async (conversationId: string) => {
    if (!window.confirm("确定删除该客服撮合记录？关联聊天消息将一并删除。")) return;
    const res = await fetch(`/api/admin/conversations/${conversationId}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert((data as { error?: string }).error ?? "删除失败");
      return;
    }
    void load();
  };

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
      const convs: ConversationRow[] = cData.conversations ?? [];
      setConversations(convs);
      setOrders(oData.orders ?? []);

      const next: Record<string, string> = {};
      for (const c of convs) {
        next[`amount-${c.id}`] = defaultAmount(c);
        next[`schedule-${c.id}`] = defaultSchedule(c);
        next[`mode-${c.id}`] = defaultMode(c);
        next[`lessons-${c.id}`] = String(c.match_lesson_count ?? 1);
        next[`notes-${c.id}`] = "";
      }
      setMatchForm((prev) => ({ ...next, ...prev }));
    } catch {
      setError("加载失败");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmMatch = async (convId: string) => {
    const conv = conversations.find((x) => x.id === convId);
    const tutorUserId = conv?.matched_tutor_id ?? conv?.related_tutor_id;
    const amount = matchForm[`amount-${convId}`];
    const schedule = matchForm[`schedule-${convId}`];
    const teachingMode = matchForm[`mode-${convId}`] || "both";

    if (!tutorUserId) {
      alert("该会话尚未关联学习伙伴，请确认家长已从「联系 TA」入口发起咨询。");
      return;
    }
    if (!amount || !schedule) {
      alert("请填写金额与上课时间");
      return;
    }

    const res = await fetch(`/api/admin/conversations/${convId}/confirm-match`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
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
    setSendingKefu(true);
    const res = await fetch(`/api/admin/conversations/${convId}/request-payment`, {
      method: "POST",
    });
    setSendingKefu(false);
    setKefuDialogConvId(null);
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "发送失败");
      return;
    }
    load();
  };

  const confirmMembership = async (convId: string) => {
    const res = await fetch(`/api/admin/conversations/${convId}/confirm-membership`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "确认失败");
      return;
    }
    const d = await res.json();
    alert(`已开通 VIP，有效期至 ${d.expiresAt ? new Date(d.expiresAt).toLocaleDateString("zh-CN") : "1 年后"}`);
    load();
  };

  const confirmPayment = async (convId: string) => {
    const res = await fetch(`/api/admin/conversations/${convId}/confirm-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentMethod: matchForm[`paymethod-${convId}`] || "wechat",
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

  const withdrawRequest = async (requestId: string) => {
    if (!confirm("确认撤单下架该需求？将从公开列表移除。")) return;
    const res = await fetch(`/api/admin/requests/${requestId}/withdraw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: "客服撮合面板撤单" }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "撤单失败");
      return;
    }
    alert("需求已撤单下架");
    load();
  };

  const withdrawOrder = async (orderId: string) => {
    if (!confirm("确认撤销该托管订单？关联需求将一并撤单下架（若尚未撤）。")) return;
    const res = await fetch(`/api/admin/orders/${orderId}/withdraw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: "客服撮合面板撤单", withdrawRequest: true }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "撤单失败");
      return;
    }
    alert("订单已撤销");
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

  const kefuConv = conversations.find((c) => c.id === kefuDialogConvId);

  if (loading) {
    return <p className="text-sm text-gray-500">加载平台操作中…</p>;
  }

  if (error) {
    return <p className="text-sm text-red-500">{error}</p>;
  }

  return (
    <Box className="space-y-8">
      <KefuCardDialog
        open={Boolean(kefuDialogConvId)}
        onOpenChange={(open) => !open && setKefuDialogConvId(null)}
        amount={
          kefuConv?.match_amount ??
          (Number(matchForm[`amount-${kefuDialogConvId ?? ""}`]) || null)
        }
        onConfirmSend={() => kefuDialogConvId && void sendPayment(kefuDialogConvId)}
        sending={sendingKefu}
      />

      <Box>
        <h3 className="mb-3 font-semibold text-boss-dark">客服撮合 · 人工收款</h3>
        <p className="mb-4 text-xs text-gray-500">
          家长通过「联系 TA」发起咨询后，学习伙伴与家长信息会自动带入，无需手填 ID。流程：确认撮合 →
          发送企业微信名片 → 家长付款 → 确认到账。
        </p>
        {conversations.length === 0 ? (
          <p className="text-sm text-gray-400">暂无待处理客服会话</p>
        ) : (
          <Box className="space-y-4">
            {conversations.map((c) => {
              const tutor = c.tutor_profile;
              const req = c.related_request;
              const tutorUserId = c.matched_tutor_id ?? c.related_tutor_id;
              const isSelfMatch = Boolean(tutorUserId && tutorUserId === c.user_id);
              const hasTutor = Boolean(tutorUserId) && !isSelfMatch;
              const requestAlreadyAssigned = Boolean(req?.assigned_tutor_user_id);
              const isMembership = isMembershipUpgradeConversation(c);

              if (isMembership) {
                return (
                  <Box key={c.id} className="rounded-xl border-2 border-amber-200 bg-amber-50/30 p-4 shadow-card">
                    <Box className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {c.profiles?.display_name || c.profiles?.email || "家长"}
                      </span>
                      <Badge className="bg-amber-100 text-amber-800">VIP 会员开通</Badge>
                      <Badge>{PAYMENT_LABELS[c.payment_status] ?? c.payment_status}</Badge>
                      {c.chat_id && (
                        <a href="/admin/support" className="text-xs text-[#00BE6E] hover:underline">
                          打开客服会话
                        </a>
                      )}
                    </Box>
                    <p className="mt-2 text-sm text-gray-700">
                      {c.summary ?? `会员费 ¥${VIP_MEMBERSHIP_PRICE}/年`}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      家长点击开通后已自动发送企业微信名片；核实到账后点击下方按钮开通 VIP。
                    </p>
                    {(c.payment_status === "payment_submitted" ||
                      c.payment_status === "awaiting_payment") && (
                      <Button
                        size="sm"
                        className="mt-3"
                        variant="boss"
                        onClick={() => confirmMembership(c.id)}
                      >
                        确认会员费到账并开通 VIP
                      </Button>
                    )}
                  </Box>
                );
              }

              return (
                <Box key={c.id} className="rounded-xl border bg-white p-4 shadow-card">
                  <Box className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">
                      {c.profiles?.display_name || c.profiles?.email || "家长"}
                    </span>
                    <Badge variant="outline">{c.intent}</Badge>
                    <Badge>{PAYMENT_LABELS[c.payment_status] ?? c.payment_status}</Badge>
                    {c.order_id && (
                      <Badge className="bg-amber-50 text-amber-800 border-amber-200">
                        已预创建订单
                      </Badge>
                    )}
                    {c.chat_id && (
                      <a
                        href="/admin/support"
                        className="text-xs text-[#00BE6E] hover:underline"
                      >
                        打开客服会话
                      </a>
                    )}
                  </Box>
                  {c.summary && (
                    <p className="mt-2 text-sm text-gray-600">{c.summary}</p>
                  )}
                  {c.order_id && (
                    <p className="mt-1 text-xs text-amber-800">
                      托管订单已生成（待确认撮合/收款），订单号：{c.order_id.slice(0, 8)}…
                    </p>
                  )}

                  <Box className="mt-3 grid gap-2 sm:grid-cols-2">
                    <Box className="rounded-lg border border-[#E8FFF3] bg-[#E8FFF3]/40 p-3 sm:col-span-2">
                      <p className="text-xs font-medium text-gray-500">家长</p>
                      <p className="mt-0.5 text-sm font-semibold text-boss-dark">
                        {c.profiles?.display_name || c.profiles?.email || c.user_id.slice(0, 8)}
                      </p>
                    </Box>

                    {tutor ? (
                      <Box className="rounded-lg border bg-gray-50 p-3 sm:col-span-2">
                        <p className="text-xs font-medium text-gray-500">学习伙伴（已自动关联）</p>
                        <p className="mt-0.5 font-semibold text-boss-dark">
                          {tutor.name} · {tutor.school}
                        </p>
                        {tutor.major && (
                          <p className="text-xs text-gray-500">{tutor.major}</p>
                        )}
                        <p className="mt-1 text-sm text-[#00BE6E]">
                          参考时薪 ¥{tutor.hourly_rate}/时
                        </p>
                        <p className="mt-1 text-[10px] text-gray-400">
                          科目：{tutor.subjects?.join("、") || "—"}
                        </p>
                        {tutor.current_status && (
                          <p className="mt-1 text-xs text-gray-500">
                            状态：{tutor.current_status}
                            {tutor.active_order_count != null &&
                              ` · 进行中 ${tutor.active_order_count}/${tutor.max_concurrent_orders ?? 3}`}
                          </p>
                        )}
                      </Box>
                    ) : isSelfMatch ? (
                      <Box className="rounded-lg border border-red-200 bg-red-50 p-3 sm:col-span-2 text-sm text-red-800">
                        异常记录：家长与大学生为同一账号，无法撮合。请删除后让家长用正确流程重新接受投递。
                      </Box>
                    ) : (
                      <Box className="rounded-lg border border-amber-200 bg-amber-50 p-3 sm:col-span-2 text-sm text-amber-800">
                        {c.related_application_id
                          ? "已接受投递但尚未关联大学生，请刷新页面；若仍存在请删除后重新接受。"
                          : "未关联学习伙伴，请让家长从学长详情页「联系 TA」或接受投递后进入。"}
                      </Box>
                    )}

                    {req && (
                      <Box className="rounded-lg border bg-gray-50 p-3 sm:col-span-2">
                        <p className="text-xs font-medium text-gray-500">关联需求</p>
                        <p className="mt-0.5 text-sm font-medium">
                          {req.subject} · {req.grade} · {req.region}
                        </p>
                        {req.lifecycle_status && (
                          <Badge variant="gray" className="mt-1">
                            {LIFECYCLE_LABELS[req.lifecycle_status] ?? req.lifecycle_status}
                          </Badge>
                        )}
                        {req.assigned_tutor_user_id && (
                          <p className="mt-1 text-xs text-amber-700">已派遣，不可重复确认撮合</p>
                        )}
                        {req.admin_withdrawn_at ? (
                          <Badge variant="gray" className="mt-2">
                            已撤单下架
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-2 border-red-200 text-red-600 hover:bg-red-50"
                            onClick={() => withdrawRequest(req.id)}
                          >
                            撤单下架
                          </Button>
                        )}
                        {req.estimated_total_price != null ? (
                          <p className="text-xs text-gray-500">
                            预计总费用 ¥{req.estimated_total_price}
                            {req.tutor_expected_income != null &&
                              ` · 大学生到手 ¥${req.tutor_expected_income}`}
                            {req.expected_duration && ` · ${req.expected_duration}`}
                          </p>
                        ) : (req.budget_min != null || req.budget_max != null) ? (
                          <p className="text-xs text-gray-500">
                            预算 ¥{req.budget_min ?? "?"}-{req.budget_max ?? "?"}/时
                          </p>
                        ) : null}
                      </Box>
                    )}
                  </Box>

                  <Box className="mt-3 grid gap-2 sm:grid-cols-2">
                    <Input
                      placeholder="成交金额（元）"
                      type="number"
                      value={matchForm[`amount-${c.id}`] ?? ""}
                      onChange={(e) =>
                        setMatchForm((f) => ({ ...f, [`amount-${c.id}`]: e.target.value }))
                      }
                    />
                    <Input
                      placeholder="上课时间"
                      value={matchForm[`schedule-${c.id}`] ?? ""}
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
                      className="sm:col-span-2"
                      placeholder="备注（选填）"
                      value={matchForm[`notes-${c.id}`] ?? ""}
                      onChange={(e) =>
                        setMatchForm((f) => ({ ...f, [`notes-${c.id}`]: e.target.value }))
                      }
                    />
                  </Box>

                  <Box className="mt-3 flex flex-wrap gap-2">
                    {(isSelfMatch || !hasTutor) && !c.order_id && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-200 text-red-600 hover:bg-red-50"
                        onClick={() => void removeConversation(c.id)}
                      >
                        删除异常记录
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!hasTutor || requestAlreadyAssigned || isSelfMatch}
                      onClick={() => confirmMatch(c.id)}
                    >
                      1. 确认撮合
                    </Button>
                    <Button
                      size="sm"
                      variant="boss"
                      onClick={() => setKefuDialogConvId(c.id)}
                    >
                      2. 发送收款码 / 客服名片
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
                          placeholder="转账备注/单号（选填）"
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
                        {c.order_id ? "确认到账" : "确认到账并创建订单"}
                      </Button>
                    </Box>
                  )}
                </Box>
              );
            })}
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
                <Box className="flex flex-wrap gap-2">
                  {o.status !== "completed" && o.escrow_status === "held" && (
                    <Button size="sm" variant="outline" onClick={() => settleOrder(o.id)}>
                      确认结算给学生
                    </Button>
                  )}
                  {o.status !== "completed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      onClick={() => withdrawOrder(o.id)}
                    >
                      撤单
                    </Button>
                  )}
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
