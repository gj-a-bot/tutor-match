import type { SupabaseClient } from "@supabase/supabase-js";
import type { TeachingMode } from "@/types/database";
import { getSupportAdminId } from "@/lib/chat/support";
import { insertHubMessage } from "@/lib/chat/support-hub";
import { createEscrowOrder } from "@/lib/platform/orders";
import { formatDateRange } from "@/lib/platform/request-pricing";
import { resolveAcceptOrderAmount } from "@/lib/platform/resolve-accept-order-amount";

export interface SyncAcceptedOpsInput {
  conversationId: string;
  parentId: string;
  tutorUserId: string;
  requestId: string;
  applicationId: string;
  summary: string;
}

/** 家长接受投递后：写入客服撮合区 + 预创建托管订单 */
export async function syncConversationAfterApplicationAccepted(
  supabase: SupabaseClient,
  input: SyncAcceptedOpsInput
) {
  if (input.tutorUserId === input.parentId) {
    return { ok: false, error: "不能接受自己的投递" };
  }

  const { data: req } = await supabase
    .from("parent_requests")
    .select(
      "id,estimated_total_price,platform_service_fee,tutor_expected_income,budget_max,budget_min,hourly_rate,schedule,teaching_mode,lesson_hours,lesson_frequency,start_date,end_date,duration_weeks,lesson_frequency_text,expected_duration_text"
    )
    .eq("id", input.requestId)
    .maybeSingle();

  const amount = resolveAcceptOrderAmount(req);

  const schedule =
    req?.schedule?.trim() ||
    [formatDateRange(req?.start_date, req?.end_date), req?.lesson_frequency_text]
      .filter(Boolean)
      .join(" · ") ||
    null;

  const teachingMode = (req?.teaching_mode ?? "both") as TeachingMode;
  const now = new Date().toISOString();

  let orderId: string | null = null;

  if (amount != null && amount > 0) {
    const weeklyHours =
      req?.lesson_hours != null ? Number(req.lesson_hours) : undefined;
    const durationWeeks =
      req?.duration_weeks ??
      (req?.start_date && req?.end_date
        ? Math.max(
            1,
            Math.round(
              (new Date(req.end_date).getTime() -
                new Date(req.start_date).getTime()) /
                (7 * 24 * 60 * 60 * 1000)
            )
          )
        : undefined);

    const { order, error: orderErr } = await createEscrowOrder(supabase, {
      parentId: input.parentId,
      tutorId: input.tutorUserId,
      amount,
      isTrial: true,
      informationFeeAmount:
        req?.platform_service_fee != null
          ? Number(req.platform_service_fee)
          : undefined,
      lessonCount: durationWeeks ?? 1,
      lessonHours: weeklyHours,
      durationWeeks,
      expectedDuration: formatDateRange(req?.start_date, req?.end_date) || undefined,
      hourlyRate: req?.hourly_rate ?? undefined,
      requestId: input.requestId,
      applicationId: input.applicationId,
      supportConversationId: input.conversationId,
    });

    if (orderErr || !order?.id) {
      return { ok: false, error: orderErr ?? "创建订单失败" };
    }
    orderId = order.id as string;
  }

  const { error: convErr } = await supabase
    .from("support_conversations")
    .update({
      intent: "contact_tutor",
      status: "open",
      cs_status: "pending",
      related_tutor_id: input.tutorUserId,
      matched_tutor_id: input.tutorUserId,
      related_request_id: input.requestId,
      related_application_id: input.applicationId,
      payment_status: "none",
      match_amount: amount,
      match_schedule: schedule,
      match_teaching_mode: teachingMode,
      match_lesson_count: 1,
      summary: input.summary,
      order_id: orderId,
      updated_at: now,
    })
    .eq("id", input.conversationId);

  if (convErr) {
    return { ok: false, error: convErr.message };
  }

  if (orderId) {
    await supabase
      .from("chats")
      .update({ chat_type: "order", order_id: orderId })
      .eq("support_conversation_id", input.conversationId);
  }

  const adminId = await getSupportAdminId(supabase);
  if (orderId && adminId) {
    const { data: chatRow } = await supabase
      .from("support_conversations")
      .select("chat_id")
      .eq("id", input.conversationId)
      .maybeSingle();

    if (chatRow?.chat_id) {
      await insertHubMessage(supabase, {
        chatId: chatRow.chat_id as string,
        conversationId: input.conversationId,
        senderId: adminId,
        content: `【系统】已生成待确认托管订单，成交金额 ¥${amount?.toFixed(2) ?? "—"}。请在管理后台「撮合收款」中核对后确认撮合并发送收款指引。`,
        messageType: "system",
        metadata: {
          type: "order_pending_cs",
          orderId,
          applicationId: input.applicationId,
          requestId: input.requestId,
        },
        fromUser: false,
      });
    }
  }

  if (adminId) {
    const { count } = await supabase
      .from("admin_assignments")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", input.conversationId)
      .eq("status", "pending");

    if (!count) {
      await supabase.from("admin_assignments").insert({
        conversation_id: input.conversationId,
        admin_id: adminId,
        tutor_id: input.tutorUserId,
        parent_id: input.parentId,
        order_id: orderId,
        status: "pending",
        notes: input.summary,
      });
    } else {
      await supabase
        .from("admin_assignments")
        .update({
          tutor_id: input.tutorUserId,
          parent_id: input.parentId,
          order_id: orderId,
          notes: input.summary,
          updated_at: now,
        })
        .eq("conversation_id", input.conversationId)
        .eq("status", "pending");
    }
  }

  return { ok: true, orderId };
}
