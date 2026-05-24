import type { SupabaseClient } from "@supabase/supabase-js";
import { buildApplicationAcceptedResumeMessage } from "@/lib/chat/application-accepted-message";
import { getSupportAdminId } from "@/lib/chat/support";
import {
  getOrCreateSupportSession,
  getSupportMessagesPath,
  insertHubMessage,
} from "@/lib/chat/support-hub";
import { reviewApplication } from "@/lib/platform/applications";
import { setRequestMatching } from "@/lib/platform/dispatch";
import { syncConversationAfterApplicationAccepted } from "@/lib/platform/sync-accepted-application-ops";

const CS_FOLLOWUP =
  "家长已接受该学生简历并愿意试课。请核对上方简历与费用，确认撮合后发送收款码；家长付款并确认到账后订单将进入进行中。";

export async function completeParentAcceptApplication(
  supabase: SupabaseClient,
  applicationId: string,
  parentId: string
): Promise<{ ok: boolean; error?: string; redirect?: string }> {
  const review = await reviewApplication(supabase, applicationId, parentId, "accepted");
  if (!review.ok) {
    return { ok: false, error: review.error };
  }

  const { data: app, error: appErr } = await supabase
    .from("applications")
    .select(
      "id,request_id,tutor_id,tutor_profile_id,parent_id,tutor_profiles(name)"
    )
    .eq("id", applicationId)
    .eq("parent_id", parentId)
    .single();

  if (appErr || !app) {
    return { ok: true, redirect: "/messages" };
  }

  const requestId = app.request_id as string;
  const tutorUserId = app.tutor_id as string;

  if (tutorUserId === parentId) {
    return { ok: false, error: "不能接受自己的投递，请使用不同账号测试" };
  }

  if (requestId) {
    await setRequestMatching(supabase, requestId);
  }

  const resumeMsg = await buildApplicationAcceptedResumeMessage(supabase, {
    parentId,
    tutorUserId,
    requestId,
    applicationId,
  });

  const tutorName = (app.tutor_profiles as { name?: string } | null)?.name ?? "大学生";

  const sessionResult = await getOrCreateSupportSession(supabase, {
    userId: parentId,
    userRole: "parent",
    intent: "contact_tutor",
    relatedTutorId: tutorUserId,
    relatedRequestId: requestId,
    relatedApplicationId: applicationId,
    summary: `家长已接受 ${tutorName} 的投递 · 愿意试课`,
    systemMessage: {
      content: resumeMsg.content,
      messageType: resumeMsg.messageType,
      metadata: resumeMsg.metadata,
    },
  });

  if (!sessionResult.session) {
    return {
      ok: false,
      error: sessionResult.error ?? "接入客服失败",
    };
  }

  const opsSync = await syncConversationAfterApplicationAccepted(supabase, {
    conversationId: sessionResult.session.conversationId,
    parentId,
    tutorUserId,
    requestId,
    applicationId,
    summary: `家长已接受 ${tutorName} · 待客服收款`,
  });

  if (!opsSync.ok) {
    return { ok: false, error: opsSync.error ?? "同步客服撮合失败" };
  }

  const adminId = await getSupportAdminId(supabase);
  if (adminId) {
    await insertHubMessage(supabase, {
      chatId: sessionResult.session.chatId,
      conversationId: sessionResult.session.conversationId,
      senderId: adminId,
      content: CS_FOLLOWUP,
      messageType: "system",
      metadata: {
        type: "application_accepted_cs_hint",
        applicationId,
        requestId,
        tutorUserId,
        orderId: opsSync.orderId ?? null,
      },
      fromUser: false,
    });
  }

  return {
    ok: true,
    redirect: getSupportMessagesPath(sessionResult.session.chatId),
  };
}
