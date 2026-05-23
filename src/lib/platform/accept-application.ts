import type { SupabaseClient } from "@supabase/supabase-js";
import { buildContactTutorSystemMessage } from "@/lib/chat/contact-intent";
import { getSupportAdminId } from "@/lib/chat/support";
import {
  getOrCreateSupportSession,
  getSupportMessagesPath,
  insertHubMessage,
} from "@/lib/chat/support-hub";
import { reviewApplication } from "@/lib/platform/applications";
import { setRequestMatching } from "@/lib/platform/dispatch";
import { syncConversationAfterApplicationAccepted } from "@/lib/platform/sync-accepted-application-ops";

const ACCEPT_NOTICE =
  "家长已接受该大学生家教申请，请客服协助双方沟通。";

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
      "id,request_id,tutor_id,tutor_profile_id,parent_id,cover_message,tutor_profiles(id,user_id,name,school,major,grade,subjects,hourly_rate,bio,experience,available_times,teaching_mode,regions),parent_requests(id,subject,grade,region)"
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

  const resumeMsg = await buildContactTutorSystemMessage(supabase, {
    parentId,
    tutorUserId,
    requestId,
    applicationId,
  });

  const sessionResult = await getOrCreateSupportSession(supabase, {
    userId: parentId,
    userRole: "parent",
    intent: "contact_tutor",
    relatedTutorId: tutorUserId,
    relatedRequestId: requestId,
    relatedApplicationId: applicationId,
    summary: `家长已接受 ${(app.tutor_profiles as { name?: string } | null)?.name ?? "大学生"} 的投递`,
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

  const tutorName = (app.tutor_profiles as { name?: string } | null)?.name ?? "大学生";
  const opsSync = await syncConversationAfterApplicationAccepted(supabase, {
    conversationId: sessionResult.session.conversationId,
    parentId,
    tutorUserId,
    requestId,
    applicationId,
    summary: `家长已接受 ${tutorName} 的投递 · 待客服撮合收款`,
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
      content: ACCEPT_NOTICE,
      messageType: "system",
      metadata: {
        type: "application_accepted",
        applicationId,
        requestId,
        tutorUserId,
      },
      fromUser: false,
    });
  }

  return {
    ok: true,
    redirect: getSupportMessagesPath(sessionResult.session.chatId),
  };
}
