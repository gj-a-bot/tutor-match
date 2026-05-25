import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/types/database";
import type { SupportIntent } from "@/types/platform";
import {
  getOrCreateSupportSession,
  getSupportMessagesPath,
  type OpenSupportSessionInput,
} from "@/lib/chat/support-hub";

export interface ContactIntentInput {
  userId: string;
  userRole: UserRole;
  intent: SupportIntent;
  relatedTutorId?: string;
  relatedRequestId?: string;
  relatedApplicationId?: string;
  summary?: string;
  systemMessage?: OpenSupportSessionInput["systemMessage"];
  userMessage?: string;
}

/** 打开/复用用户唯一客服会话（不重复创建） */
export async function openSupportSession(
  supabase: SupabaseClient,
  input: ContactIntentInput
) {
  return getOrCreateSupportSession(supabase, {
    userId: input.userId,
    userRole: input.userRole,
    intent: input.intent,
    relatedTutorId: input.relatedTutorId,
    relatedRequestId: input.relatedRequestId,
    relatedApplicationId: input.relatedApplicationId,
    summary: input.summary,
    systemMessage: input.systemMessage,
    userMessage: input.userMessage,
  });
}

/** @deprecated 使用 openSupportSession */
export async function createSupportConversation(
  supabase: SupabaseClient,
  input: ContactIntentInput
) {
  const result = await openSupportSession(supabase, input);
  return {
    conversationId: result.session?.conversationId ?? null,
    chatId: result.session?.chatId ?? null,
    error: result.error,
  };
}

export { getSupportMessagesPath as getSupportChatPath } from "@/lib/chat/support-hub";
