import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/types/database";
import type { SupportIntent } from "@/types/platform";
import { ensureSupportChat, getSupportAdminId } from "@/lib/chat/support";
import { safeQuery } from "@/lib/supabase/safe-query";
import { maskMessageContent } from "@/lib/contact-mask";
import { setRequestMatching } from "@/lib/platform/dispatch";
import { maybeSendWelcomeKefuCard } from "@/lib/chat/kefu-welcome";

export interface OpenSupportSessionInput {
  userId: string;
  userRole: UserRole;
  intent?: SupportIntent;
  relatedTutorId?: string;
  relatedRequestId?: string;
  relatedApplicationId?: string;
  summary?: string;
  /** 用户发送的附言（如快捷语） */
  userMessage?: string;
  /** 系统结构化消息（如联系大学生） */
  systemMessage?: {
    content: string;
    messageType: string;
    metadata?: Record<string, unknown>;
  };
}

export interface SupportSession {
  conversationId: string;
  chatId: string;
}

/** 获取或创建用户唯一客服会话（不重复新建） */
export async function getOrCreateSupportSession(
  supabase: SupabaseClient,
  input: OpenSupportSessionInput
): Promise<{ session: SupportSession | null; error?: string }> {
  return safeQuery(
    "getOrCreateSupportSession",
    async () => {
      const adminId = await getSupportAdminId(supabase);
      if (!adminId) {
        return { session: null, error: "暂无平台客服，请稍后再试" };
      }

      const { chatId, error: chatError } = await ensureSupportChat(
        supabase,
        input.userId,
        input.userRole
      );
      if (!chatId) {
        return { session: null, error: chatError };
      }

      let conv: Awaited<ReturnType<typeof findConversationByUser>> = await findConversationByUser(
        supabase,
        input.userId
      );

      if (!conv) {
        const { data: created, error: insertErr } = await supabase
          .from("support_conversations")
          .insert({
            user_id: input.userId,
            intent: input.intent ?? "general",
            status: "open",
            cs_status: "pending",
            related_tutor_id: input.relatedTutorId ?? null,
            related_request_id: input.relatedRequestId ?? null,
            related_application_id: input.relatedApplicationId ?? null,
            summary: input.summary ?? null,
            chat_id: chatId,
          })
          .select(
            "id,chat_id,intent,status,related_tutor_id,related_request_id,related_application_id,summary"
          )
          .single();

        if (insertErr) {
          if (insertErr.code === "23505") {
            conv = await findConversationByUser(supabase, input.userId);
          } else {
            return { session: null, error: insertErr.message };
          }
        } else {
          conv = created;
        }
      } else {
        await supabase
          .from("support_conversations")
          .update({
            intent: input.intent ?? conv.intent,
            related_tutor_id: input.relatedTutorId ?? conv.related_tutor_id,
            related_request_id: input.relatedRequestId ?? conv.related_request_id,
            related_application_id:
              input.relatedApplicationId ?? conv.related_application_id,
            summary: input.summary ?? conv.summary,
            chat_id: chatId,
            status: conv.status === "closed" ? "open" : conv.status,
            cs_status: "pending",
            updated_at: new Date().toISOString(),
          })
          .eq("id", conv.id);

        const reqId = input.relatedRequestId ?? conv.related_request_id;
        if (reqId && (input.intent === "match_request" || input.intent === "contact_tutor")) {
          await setRequestMatching(supabase, reqId);
        }
      }

      if (!conv?.id) {
        return { session: null, error: "创建客服会话失败" };
      }

      await supabase
        .from("support_conversations")
        .update({ chat_id: chatId, updated_at: new Date().toISOString() })
        .eq("id", conv.id);

      await supabase
        .from("support_conversations")
        .update({ status: "closed", cs_status: "completed" })
        .eq("user_id", input.userId)
        .neq("id", conv.id);

      await supabase
        .from("chats")
        .update({
          chat_type: "support",
          support_conversation_id: conv.id,
        })
        .eq("id", chatId);

      if (input.systemMessage) {
        await insertHubMessage(supabase, {
          chatId,
          conversationId: conv.id,
          senderId: input.userId,
          content: input.systemMessage.content,
          messageType: input.systemMessage.messageType,
          metadata: input.systemMessage.metadata,
          fromUser: true,
        });
      }

      if (input.userMessage?.trim()) {
        await insertHubMessage(supabase, {
          chatId,
          conversationId: conv.id,
          senderId: input.userId,
          content: input.userMessage.trim(),
          messageType: "text",
          fromUser: true,
        });
      }

      const userEngaged = !!(input.userMessage?.trim() || input.systemMessage);
      if (
        userEngaged &&
        input.intent !== "membership_upgrade"
      ) {
        await maybeSendWelcomeKefuCard(supabase, {
          chatId,
          conversationId: conv.id,
        });
      }

      if (
        input.intent === "contact_tutor" ||
        input.intent === "membership_upgrade" ||
        input.relatedTutorId
      ) {
        const { count } = await supabase
          .from("admin_assignments")
          .select("id", { count: "exact", head: true })
          .eq("conversation_id", conv.id)
          .eq("status", "pending");
        if (!count) {
          await supabase.from("admin_assignments").insert({
            conversation_id: conv.id,
            admin_id: adminId,
            tutor_id: input.relatedTutorId ?? null,
            parent_id: input.userRole === "parent" ? input.userId : null,
            status: "pending",
            notes:
              input.intent === "membership_upgrade"
                ? (input.summary ?? "VIP会员开通")
                : (input.summary ?? "待客服撮合"),
          });
        }
      }

      return {
        session: { conversationId: conv.id, chatId },
      };
    },
    { session: null, error: "接入客服失败" }
  );
}

async function findConversationByUser(supabase: SupabaseClient, userId: string) {
  const { data: rows } = await supabase
    .from("support_conversations")
    .select("id,chat_id,intent,status,related_tutor_id,related_request_id,related_application_id,summary,last_message_at,updated_at")
    .eq("user_id", userId)
    .neq("status", "closed")
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .order("updated_at", { ascending: false })
    .limit(5);

  if (!rows?.length) {
    const { data: anyRow } = await supabase
      .from("support_conversations")
      .select("id,chat_id,intent,status,related_tutor_id,related_request_id,related_application_id,summary")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return anyRow;
  }

  return rows[0];
}

/** 按 chat_id 查找会话，若无则按用户主会话绑定 */
export async function resolveConversationForChat(
  supabase: SupabaseClient,
  chatId: string,
  userId: string,
  userRole: UserRole
) {
  const { data: byChat } = await supabase
    .from("support_conversations")
    .select("id,chat_id,user_id")
    .eq("chat_id", chatId)
    .maybeSingle();

  if (byChat?.id) return byChat.id;

  const primary = await findConversationByUser(supabase, userId);
  if (primary?.id) {
    await supabase
      .from("support_conversations")
      .update({ chat_id: chatId, updated_at: new Date().toISOString() })
      .eq("id", primary.id);
    await supabase
      .from("chats")
      .update({ support_conversation_id: primary.id, chat_type: "support" })
      .eq("id", chatId);
    return primary.id;
  }

  const result = await getOrCreateSupportSession(supabase, {
    userId,
    userRole,
    intent: "general",
  });
  return result.session?.conversationId ?? null;
}

export async function insertHubMessage(
  supabase: SupabaseClient,
  opts: {
    chatId: string;
    conversationId: string;
    senderId: string;
    content: string;
    messageType?: string;
    metadata?: Record<string, unknown>;
    fromUser: boolean;
  }
) {
  const masked = maskMessageContent(opts.content);
  const now = new Date().toISOString();

  const { error } = await supabase.from("messages").insert({
    chat_id: opts.chatId,
    sender_id: opts.senderId,
    content: opts.content,
    content_masked: masked,
    message_type: opts.messageType ?? "text",
    metadata: opts.metadata ?? null,
  });

  if (error) throw error;

  const preview =
    opts.messageType === "contact_intent"
      ? "【家长想联系学习伙伴】"
      : opts.content.slice(0, 120);

  const convPatch: Record<string, unknown> = {
    last_message: preview,
    last_message_at: now,
    updated_at: now,
  };

  if (opts.fromUser) {
    const { data: conv } = await supabase
      .from("support_conversations")
      .select("unread_count_admin")
      .eq("id", opts.conversationId)
      .single();
    convPatch.unread_count_admin = (conv?.unread_count_admin ?? 0) + 1;
    convPatch.cs_status = "pending";
  } else {
    const { data: conv } = await supabase
      .from("support_conversations")
      .select("unread_count_user")
      .eq("id", opts.conversationId)
      .single();
    convPatch.unread_count_user = (conv?.unread_count_user ?? 0) + 1;
    convPatch.cs_status = "replied";
  }

  const { error: convErr } = await supabase
    .from("support_conversations")
    .update(convPatch)
    .eq("id", opts.conversationId);

  if (convErr) {
    console.warn("update support_conversations:", convErr.message);
  }

  await supabase
    .from("chats")
    .update({ last_message: preview, last_message_at: now })
    .eq("id", opts.chatId);
}

export async function markConversationRead(
  supabase: SupabaseClient,
  conversationId: string,
  asAdmin: boolean
) {
  const patch = asAdmin
    ? { unread_count_admin: 0 }
    : { unread_count_user: 0 };
  await supabase.from("support_conversations").update(patch).eq("id", conversationId);
}

export function getSupportMessagesPath(chatId?: string) {
  return chatId ? `/messages?chat=${chatId}` : "/messages";
}
