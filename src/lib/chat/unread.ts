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
  const { total } = await computeUserUnread(supabase, userId);
  return total;
}

/** 用户未读：消息计数 + 客服会话 unread_count_user（取较大值合并） */
export async function computeUserUnread(
  supabase: SupabaseClient,
  userId: string
): Promise<{ total: number; byChat: Record<string, number> }> {
  const byChat: Record<string, number> = {};
  let total = 0;

  const { data: chats, error: chatsError } = await supabase
    .from("chats")
    .select("id")
    .or(`parent_id.eq.${userId},tutor_id.eq.${userId}`);

  if (!chatsError && chats?.length) {
    const chatIds = chats.map((c) => c.id);
    const { data: participants } = await supabase
      .from("chat_participants")
      .select("chat_id, last_read_at")
      .eq("user_id", userId)
      .in("chat_id", chatIds);

    const readMap = new Map(
      (participants || []).map((p) => [p.chat_id, p.last_read_at ?? EPOCH])
    );

    const countResults = await Promise.all(
      chatIds.map(async (chatId) => {
        const lastRead = readMap.get(chatId) ?? EPOCH;
        const { count, error } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("chat_id", chatId)
          .neq("sender_id", userId)
          .gt("created_at", lastRead);
        if (error) return [chatId, 0] as const;
        return [chatId, count ?? 0] as const;
      })
    );

    for (const [chatId, n] of countResults) {
      if (n > 0) {
        byChat[chatId] = n;
        total += n;
      }
    }
  }

  const { data: supportRows } = await supabase
    .from("support_conversations")
    .select("chat_id,unread_count_user")
    .eq("user_id", userId)
    .gt("unread_count_user", 0);

  for (const row of supportRows ?? []) {
    const n = row.unread_count_user ?? 0;
    if (n <= 0 || !row.chat_id) continue;
    const prev = byChat[row.chat_id] ?? 0;
    if (n > prev) {
      total += n - prev;
      byChat[row.chat_id] = n;
    }
  }

  return { total, byChat };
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

/** 单会话已读（打开聊天时调用） */
export async function markSingleChatAsReadForUser(
  supabase: SupabaseClient,
  userId: string,
  chatId: string
) {
  const now = new Date().toISOString();
  try {
    await supabase.from("chat_participants").upsert(
      { chat_id: chatId, user_id: userId, last_read_at: now },
      { onConflict: "chat_id,user_id" }
    );

    await supabase
      .from("support_conversations")
      .update({ unread_count_user: 0 })
      .eq("user_id", userId)
      .eq("chat_id", chatId);
  } catch (err) {
    console.warn("markSingleChatAsReadForUser:", err);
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
