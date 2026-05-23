import type { SupabaseClient } from "@supabase/supabase-js";
import type { TeachingMode } from "@/types/database";
import { getSupportAdminId } from "@/lib/chat/support";

export interface SyncAcceptedOpsInput {
  conversationId: string;
  parentId: string;
  tutorUserId: string;
  requestId: string;
  applicationId: string;
  summary: string;
}

/** 家长接受投递后：写入客服撮合区所需字段，便于后台直接确认撮合 */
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
      "id,estimated_total_price,budget_max,budget_min,hourly_rate,schedule,teaching_mode,lesson_frequency_text,expected_duration_text"
    )
    .eq("id", input.requestId)
    .maybeSingle();

  const amount =
    req?.estimated_total_price != null && Number(req.estimated_total_price) > 0
      ? Number(req.estimated_total_price)
      : req?.budget_max != null
        ? Number(req.budget_max)
        : req?.hourly_rate != null
          ? Number(req.hourly_rate)
          : null;

  const schedule =
    req?.schedule?.trim() ||
    [req?.lesson_frequency_text, req?.expected_duration_text]
      .filter(Boolean)
      .join(" · ") ||
    null;

  const teachingMode = (req?.teaching_mode ?? "both") as TeachingMode;
  const now = new Date().toISOString();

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
      updated_at: now,
    })
    .eq("id", input.conversationId);

  if (convErr) {
    return { ok: false, error: convErr.message };
  }

  const adminId = await getSupportAdminId(supabase);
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
        status: "pending",
        notes: input.summary,
      });
    } else {
      await supabase
        .from("admin_assignments")
        .update({
          tutor_id: input.tutorUserId,
          parent_id: input.parentId,
          notes: input.summary,
          updated_at: now,
        })
        .eq("conversation_id", input.conversationId)
        .eq("status", "pending");
    }
  }

  return { ok: true };
}
