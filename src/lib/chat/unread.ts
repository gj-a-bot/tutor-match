import { safeQuery } from "@/lib/supabase/safe-query";
import type { SupabaseClient } from "@supabase/supabase-js";

const EPOCH = "1970-01-01T00:00:00.000Z";

/** 各会话未读数（对方发送且晚于 last_read_at 的消息） */
export async function fetchUnreadByChat(
  supabase: SupabaseClient,
  userId: string
): Promise<Map<string, number>> {
  return safeQuery("fetchUnreadByChat", async () => {
    const { data: chats, error: chatsError } = await supabase
      .from("chats")
      .select("id")
      .or(`parent_id.eq.${userId},tutor_id.eq.${userId}`);

    if (chatsError) throw chatsError;
    if (!chats?.length) return new Map();

    const chatIds = chats.map((c) => c.id);

    const { data: participants, error: partError } = await supabase
      .from("chat_participants")
      .select("chat_id, last_read_at")
      .eq("user_id", userId)
      .in("chat_id", chatIds);

    if (partError) throw partError;

    const readMap = new Map(
      (participants || []).map((p) => [p.chat_id, p.last_read_at ?? EPOCH])
    );

    const { data: messages, error: msgError } = await supabase
      .from("messages")
      .select("chat_id, sender_id, created_at")
      .in("chat_id", chatIds)
      .neq("sender_id", userId);

    if (msgError) throw msgError;

    const unreadMap = new Map<string, number>();
    for (const id of chatIds) unreadMap.set(id, 0);

    for (const msg of messages || []) {
      const lastRead = readMap.get(msg.chat_id) ?? EPOCH;
      if (msg.created_at > lastRead) {
        unreadMap.set(msg.chat_id, (unreadMap.get(msg.chat_id) || 0) + 1);
      }
    }

    return unreadMap;
  }, new Map());
}

export async function fetchTotalUnread(
  supabase: SupabaseClient,
  userId: string
): Promise<number> {
  const byChat = await fetchUnreadByChat(supabase, userId);
  let total = 0;
  byChat.forEach((n) => {
    total += n;
  });
  return total;
}

/** 打开会话时标记已读 */
export async function markChatAsRead(
  supabase: SupabaseClient,
  chatId: string,
  userId: string
) {
  try {
    await supabase.from("chat_participants").upsert(
      {
        chat_id: chatId,
        user_id: userId,
        last_read_at: new Date().toISOString(),
      },
      { onConflict: "chat_id,user_id" }
    );
  } catch (err) {
    console.warn("markChatAsRead:", err);
  }
}

/** 进入消息页：标记用户全部会话已读，并清零客服会话未读计数 */
export async function markAllChatsAsReadForUser(
  supabase: SupabaseClient,
  userId: string,
  options?: { clearSupportUserUnread?: boolean }
) {
  const now = new Date().toISOString();

  try {
    const { data: chats } = await supabase
      .from("chats")
      .select("id")
      .or(`parent_id.eq.${userId},tutor_id.eq.${userId}`);

    if (chats?.length) {
      await supabase.from("chat_participants").upsert(
        chats.map((c) => ({
          chat_id: c.id,
          user_id: userId,
          last_read_at: now,
        })),
        { onConflict: "chat_id,user_id" }
      );
    }

    if (options?.clearSupportUserUnread !== false) {
      await supabase
        .from("support_conversations")
        .update({ unread_count_user: 0 })
        .eq("user_id", userId);
    }
  } catch (err) {
    console.warn("markAllChatsAsReadForUser:", err);
  }
}
