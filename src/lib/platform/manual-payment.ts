import type { SupabaseClient } from "@supabase/supabase-js";
import type { ManualPaymentStatus, PaymentQrSettings } from "@/types/platform";
import type { TeachingMode } from "@/types/database";
import { createEscrowOrder } from "@/lib/platform/orders";
import { dispatchTutorToRequest } from "@/lib/platform/dispatch";
import { markRequestInProgress } from "@/lib/platform/order-lifecycle";
import { completeOrderLifecycle } from "@/lib/platform/order-lifecycle";
import { getSupportAdminId } from "@/lib/chat/support";
import { KEFU_WECHAT_CARD_URL } from "@/lib/constants/support-assets";
import { hasKefuWechatCardInChat } from "@/lib/chat/kefu-welcome";
import { safeQuery } from "@/lib/supabase/safe-query";

export interface ConfirmMatchInput {
  conversationId: string;
  adminId: string;
  tutorId: string;
  amount: number;
  lessonCount?: number;
  schedule: string;
  teachingMode: TeachingMode;
  notes?: string;
}

export async function getPaymentQrSettings(
  supabase: SupabaseClient
): Promise<PaymentQrSettings> {
  const { data } = await supabase
    .from("platform_settings")
    .select("key,value")
    .in("key", ["payment_qr_wechat", "payment_qr_alipay", "payment_instructions"]);

  const map = new Map((data || []).map((r) => [r.key, r.value]));
  const wechat = map.get("payment_qr_wechat") as { url?: string } | undefined;
  const alipay = map.get("payment_qr_alipay") as { url?: string } | undefined;
  const instructions = map.get("payment_instructions");

  return {
    wechatUrl: wechat?.url ?? "",
    alipayUrl: alipay?.url ?? "",
    instructions:
      typeof instructions === "string"
        ? instructions
        : "请使用微信或支付宝扫码付款，付款后点击「我已付款」等待客服确认。",
  };
}

/** 客服确认撮合信息（需求/价格/时间/方式） */
export async function confirmMatchDetails(
  supabase: SupabaseClient,
  input: ConfirmMatchInput
) {
  return safeQuery(
    "confirmMatchDetails",
    async () => {
      const { error } = await supabase
        .from("support_conversations")
        .update({
          matched_tutor_id: input.tutorId,
          match_amount: input.amount,
          match_lesson_count: input.lessonCount ?? 1,
          match_schedule: input.schedule,
          match_teaching_mode: input.teachingMode,
          match_notes: input.notes ?? null,
          payment_status: "match_confirmed" as ManualPaymentStatus,
          status: "assigned",
          updated_at: new Date().toISOString(),
        })
        .eq("id", input.conversationId);

      if (error) return { ok: false, error: error.message };

      const { data: conv } = await supabase
        .from("support_conversations")
        .select("id,related_request_id,related_application_id")
        .eq("id", input.conversationId)
        .single();

      if (conv?.related_request_id) {
        const dispatch = await dispatchTutorToRequest(supabase, {
          requestId: conv.related_request_id,
          tutorUserId: input.tutorId,
          applicationId: conv.related_application_id,
          adminId: input.adminId,
          conversationId: input.conversationId,
        });
        if (!dispatch.ok) {
          return { ok: false, error: dispatch.error };
        }
      }

      return { ok: true, error: undefined };
    },
    { ok: false, error: "确认撮合信息失败" }
  );
}

/** 客服发送收款指引（系统消息 + 待付款状态） */
export async function requestOfflinePayment(
  supabase: SupabaseClient,
  conversationId: string,
  adminId: string
) {
  return safeQuery(
    "requestOfflinePayment",
    async () => {
      const { data: conv, error: convError } = await supabase
        .from("support_conversations")
        .select("id,chat_id,match_amount,payment_status")
        .eq("id", conversationId)
        .single();

      if (convError || !conv?.chat_id) {
        return { ok: false, error: convError?.message ?? "会话未绑定聊天" };
      }

      const amountReady = Number(conv.match_amount || 0) > 0;
      const canSend =
        conv.payment_status === "match_confirmed" ||
        conv.payment_status === "awaiting_payment" ||
        (conv.payment_status === "none" && amountReady);

      if (!canSend) {
        return { ok: false, error: "请先填写成交金额，或完成撮合确认" };
      }

      if (conv.payment_status === "awaiting_payment") {
        return { ok: true, error: undefined };
      }

      const qr = await getPaymentQrSettings(supabase);
      const amount = Number(conv.match_amount || 0);
      const lines = [
        "【平台收款通知】",
        `应付金额：¥${amount.toFixed(2)}`,
        qr.instructions,
        "请长按识别下方企业微信名片，添加平台客服完成付款。",
        "付款后请在会话中点击「我已付款」，等待客服人工确认到账。",
      ];

      const { error: msgError } = await supabase.from("messages").insert({
        chat_id: conv.chat_id,
        sender_id: adminId,
        content: lines.join("\n"),
        content_masked: lines.join("\n"),
        message_type: "system",
      });

      if (msgError) return { ok: false, error: msgError.message };

      const hasCard = await hasKefuWechatCardInChat(supabase, conv.chat_id);
      if (!hasCard) {
        const { error: cardError } = await supabase.from("messages").insert({
          chat_id: conv.chat_id,
          sender_id: adminId,
          content: "【企业微信客服名片】请添加客服微信",
          content_masked: "【企业微信客服名片】请添加客服微信",
          message_type: "image",
          metadata: {
            type: "kefu_wechat_card",
            imageUrl: KEFU_WECHAT_CARD_URL,
            alt: "优学平台企业微信客服",
          },
        });

        if (cardError) return { ok: false, error: cardError.message };
      }

      await supabase
        .from("chats")
        .update({
          last_message: "【平台收款通知】",
          last_message_at: new Date().toISOString(),
        })
        .eq("id", conv.chat_id);

      await supabase
        .from("support_conversations")
        .update({
          payment_status: "awaiting_payment",
          updated_at: new Date().toISOString(),
        })
        .eq("id", conversationId);

      return { ok: true, error: undefined };
    },
    { ok: false, error: "发送收款指引失败" }
  );
}

/** 已派遣/已接受投递：仅标记可收款，不重复派遣 */
export async function markConversationReadyForPayment(
  supabase: SupabaseClient,
  conversationId: string,
  tutorId: string
) {
  return safeQuery(
    "markConversationReadyForPayment",
    async () => {
      const { error } = await supabase
        .from("support_conversations")
        .update({
          matched_tutor_id: tutorId,
          payment_status: "match_confirmed" as ManualPaymentStatus,
          status: "assigned",
          updated_at: new Date().toISOString(),
        })
        .eq("id", conversationId);

      if (error) return { ok: false, error: error.message };
      return { ok: true, error: undefined };
    },
    { ok: false, error: "准备收款失败" }
  );
}

export interface SendPaymentGuideInput {
  conversationId: string;
  adminId: string;
  tutorId: string;
  amount: number;
  schedule: string;
  teachingMode?: TeachingMode;
  lessonCount?: number;
  requestId?: string | null;
  requestAlreadyAssigned?: boolean;
}

/** 一键：确认撮合（如需）并发送收款名片 */
export async function sendPaymentGuideQuick(
  supabase: SupabaseClient,
  input: SendPaymentGuideInput
) {
  return safeQuery(
    "sendPaymentGuideQuick",
    async () => {
      const { data: conv } = await supabase
        .from("support_conversations")
        .select("id,payment_status,match_amount")
        .eq("id", input.conversationId)
        .single();

      if (!conv) return { ok: false, error: "会话不存在" };

      if (conv.payment_status === "awaiting_payment") {
        return { ok: true, error: undefined, alreadySent: true };
      }

      if (
        conv.payment_status === "none" ||
        conv.payment_status === "match_confirmed"
      ) {
        if (input.requestAlreadyAssigned && input.requestId) {
          const ready = await markConversationReadyForPayment(
            supabase,
            input.conversationId,
            input.tutorId
          );
          if (!ready.ok) return { ok: false, error: ready.error };
        } else if (conv.payment_status === "none") {
          const confirmed = await confirmMatchDetails(supabase, {
            conversationId: input.conversationId,
            adminId: input.adminId,
            tutorId: input.tutorId,
            amount: input.amount,
            lessonCount: input.lessonCount ?? 1,
            schedule: input.schedule,
            teachingMode: input.teachingMode ?? "both",
          });
          if (!confirmed.ok) return { ok: false, error: confirmed.error };
        }

        await supabase
          .from("support_conversations")
          .update({
            match_amount: input.amount,
            match_schedule: input.schedule,
            match_teaching_mode: input.teachingMode ?? "both",
            match_lesson_count: input.lessonCount ?? 1,
            updated_at: new Date().toISOString(),
          })
          .eq("id", input.conversationId);
      }

      const sent = await requestOfflinePayment(
        supabase,
        input.conversationId,
        input.adminId
      );
      if (!sent.ok) return { ok: false, error: sent.error };
      return { ok: true, error: undefined, alreadySent: false };
    },
    { ok: false, error: "发送收款失败" }
  );
}

/** 家长标记已线下付款 */
export async function submitPaymentReport(
  supabase: SupabaseClient,
  conversationId: string,
  userId: string
) {
  return safeQuery(
    "submitPaymentReport",
    async () => {
      const { data: conv } = await supabase
        .from("support_conversations")
        .select("id,user_id,chat_id,payment_status")
        .eq("id", conversationId)
        .eq("user_id", userId)
        .single();

      if (!conv) return { ok: false, error: "会话不存在" };
      if (conv.payment_status !== "awaiting_payment") {
        return { ok: false, error: "当前状态无法提交付款" };
      }

      const { error } = await supabase
        .from("support_conversations")
        .update({
          payment_status: "payment_submitted",
          payment_submitted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", conversationId);

      if (error) return { ok: false, error: error.message };

      if (conv.chat_id) {
        await supabase.from("messages").insert({
          chat_id: conv.chat_id,
          sender_id: userId,
          content: "【家长已提交】我已完成线下付款，请客服核实到账。",
          content_masked: "【家长已提交】我已完成线下付款，请客服核实到账。",
        });
      }

      return { ok: true, error: undefined };
    },
    { ok: false, error: "提交失败" }
  );
}

/** 管理员人工确认到账并创建托管订单 */
export async function confirmPaymentAndCreateOrder(
  supabase: SupabaseClient,
  conversationId: string,
  adminId: string,
  opts?: { paymentMethod?: string; paymentReference?: string; adminNote?: string }
) {
  return safeQuery(
    "confirmPaymentAndCreateOrder",
    async () => {
      const { data: conv, error: convError } = await supabase
        .from("support_conversations")
        .select(
          "id,user_id,related_request_id,related_application_id,matched_tutor_id,related_tutor_id,match_amount,match_lesson_count,payment_status,order_id"
        )
        .eq("id", conversationId)
        .single();

      if (convError || !conv) {
        return { orderId: null, error: convError?.message ?? "会话不存在" };
      }

      const hasExistingOrder = Boolean(conv.order_id);

      if (
        !hasExistingOrder &&
        conv.payment_status !== "payment_submitted" &&
        conv.payment_status !== "awaiting_payment"
      ) {
        return { orderId: null, error: "请等待家长付款或提交后再确认到账" };
      }

      const tutorId = conv.matched_tutor_id ?? conv.related_tutor_id;
      if (!tutorId) {
        return { orderId: null, error: "未指定学习伙伴，无法创建订单" };
      }

      let amount = Number(conv.match_amount || 0);
      let orderSnapshot: {
        lessonFrequency?: number;
        lessonHours?: number;
        durationWeeks?: number;
        expectedDuration?: string;
        hourlyRate?: number;
        lessonCount?: number;
      } = { lessonCount: conv.match_lesson_count ?? 1 };

      let informationFeeAmount: number | undefined;

      if (conv.related_request_id) {
        const { data: req } = await supabase
          .from("parent_requests")
          .select(
            "estimated_total_price,platform_service_fee,lesson_frequency,lesson_hours,duration_weeks,expected_duration,hourly_rate"
          )
          .eq("id", conv.related_request_id)
          .maybeSingle();

        if (req?.platform_service_fee != null) {
          informationFeeAmount = Number(req.platform_service_fee);
        }

        if (req?.estimated_total_price != null && Number(req.estimated_total_price) > 0) {
          if (amount <= 0) amount = Number(req.estimated_total_price);
          orderSnapshot = {
            lessonFrequency: req.lesson_frequency ?? undefined,
            lessonHours: req.lesson_hours != null ? Number(req.lesson_hours) : undefined,
            durationWeeks: req.duration_weeks ?? undefined,
            expectedDuration: req.expected_duration ?? undefined,
            hourlyRate: req.hourly_rate ?? undefined,
            lessonCount:
              (req.lesson_frequency ?? 1) * (req.duration_weeks ?? 1) ||
              conv.match_lesson_count ||
              1,
          };
        }
      }

      if (amount <= 0) {
        return { orderId: null, error: "金额无效" };
      }

      const now = new Date().toISOString();
      let orderId = conv.order_id as string | null;

      if (!orderId) {
        const { order, error: orderError } = await createEscrowOrder(supabase, {
          parentId: conv.user_id,
          tutorId,
          amount,
          isTrial: true,
          informationFeeAmount,
          lessonCount: orderSnapshot.lessonCount,
          lessonFrequency: orderSnapshot.lessonFrequency,
          lessonHours: orderSnapshot.lessonHours,
          durationWeeks: orderSnapshot.durationWeeks,
          expectedDuration: orderSnapshot.expectedDuration,
          hourlyRate: orderSnapshot.hourlyRate,
          requestId: conv.related_request_id ?? undefined,
          applicationId: conv.related_application_id ?? undefined,
          supportConversationId: conv.id,
        });

        if (orderError || !order?.id) {
          return { orderId: null, error: orderError ?? "创建订单失败" };
        }
        orderId = order.id as string;
      }

      await supabase
        .from("orders")
        .update({
          status: "in_progress",
          escrow_status: "held",
          payment_method: opts?.paymentMethod ?? "offline",
          payment_reference: opts?.paymentReference ?? null,
          payment_confirmed_at: now,
          payment_confirmed_by: adminId,
          admin_note: opts?.adminNote ?? null,
          updated_at: now,
        })
        .eq("id", orderId);

      await supabase
        .from("support_conversations")
        .update({
          payment_status: "payment_confirmed",
          payment_confirmed_at: now,
          payment_confirmed_by: adminId,
          order_id: orderId,
          status: "resolved",
          updated_at: now,
        })
        .eq("id", conversationId);

      await supabase
        .from("admin_assignments")
        .update({ order_id: orderId, status: "completed", updated_at: now })
        .eq("conversation_id", conversationId);

      if (conv.related_request_id) {
        await markRequestInProgress(supabase, conv.related_request_id, orderId);
      }

      const adminSupportId = await getSupportAdminId(supabase);
      if (adminSupportId && conv.user_id) {
        await supabase
          .from("chats")
          .update({ chat_type: "order", order_id: orderId })
          .eq("support_conversation_id", conversationId);
      }

      return { orderId, error: undefined };
    },
    { orderId: null, error: "确认到账失败" }
  );
}

/** 管理员手动结算给学生 */
export async function settleOrderManually(
  supabase: SupabaseClient,
  orderId: string,
  adminId: string,
  adminNote?: string
) {
  return safeQuery(
    "settleOrderManually",
    async () => {
      const { data: order } = await supabase
        .from("orders")
        .select("id,status,escrow_status,tutor_id")
        .eq("id", orderId)
        .single();

      if (!order) return { ok: false, error: "订单不存在" };
      if (order.status === "completed") {
        return { ok: true, error: undefined };
      }

      const lifecycle = await completeOrderLifecycle(supabase, orderId);
      if (!lifecycle.ok) return { ok: false, error: lifecycle.error };

      const now = new Date().toISOString();
      await supabase
        .from("orders")
        .update({
          settled_at: now,
          settled_by: adminId,
          admin_note: adminNote ?? null,
          updated_at: now,
        })
        .eq("id", orderId);

      return { ok: true, error: undefined };
    },
    { ok: false, error: "结算失败" }
  );
}
