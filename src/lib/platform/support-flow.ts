import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/types/database";
import type { SupportIntent } from "@/types/platform";
import { ensureSupportChat, getSupportAdminId } from "@/lib/chat/support";
import { safeQuery } from "@/lib/supabase/safe-query";

export interface ContactIntentInput {
  userId: string;
  userRole: UserRole;
  intent: SupportIntent;
  relatedTutorId?: string;
  relatedRequestId?: string;
  relatedApplicationId?: string;
  summary?: string;
}

/**
 * 家长/学生「联系」统一走平台客服，禁止用户间直聊。
 * 创建 support_conversation + 绑定客服 chat。
 */
export async function createSupportConversation(
  supabase: SupabaseClient,
  input: ContactIntentInput
): Promise<{ conversationId: string | null; chatId: string | null; error?: string }> {
  return safeQuery(
    "createSupportConversation",
    async () => {
      const adminId = await getSupportAdminId(supabase);
      if (!adminId) {
        return { conversationId: null, chatId: null, error: "暂无平台客服，请稍后再试" };
      }

      const { data: conv, error: convError } = await supabase
        .from("support_conversations")
        .insert({
          user_id: input.userId,
          intent: input.intent,
          status: "open",
          related_tutor_id: input.relatedTutorId ?? null,
          related_request_id: input.relatedRequestId ?? null,
          related_application_id: input.relatedApplicationId ?? null,
          summary: input.summary ?? null,
        })
        .select("id")
        .single();

      if (convError) {
        return { conversationId: null, chatId: null, error: convError.message };
      }

      const { chatId, error: chatError } = await ensureSupportChat(
        supabase,
        input.userId,
        input.userRole
      );

      if (!chatId) {
        return { conversationId: conv.id, chatId: null, error: chatError };
      }

      await supabase
        .from("chats")
        .update({
          chat_type: "support",
          support_conversation_id: conv.id,
        })
        .eq("id", chatId);

      await supabase
        .from("support_conversations")
        .update({ chat_id: chatId })
        .eq("id", conv.id);

      await supabase.from("admin_assignments").insert({
        conversation_id: conv.id,
        admin_id: adminId,
        tutor_id: input.relatedTutorId ?? null,
        parent_id: input.userId,
        status: "pending",
        notes: input.summary ?? "待客服审核撮合",
      });

      return { conversationId: conv.id, chatId };
    },
    { conversationId: null, chatId: null, error: "创建客服会话失败" }
  );
}

export function getSupportChatPath(chatId: string) {
  return `/messages?chat=${chatId}&support=1`;
}
