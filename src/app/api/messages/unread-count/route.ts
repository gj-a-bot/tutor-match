import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const EPOCH = "1970-01-01T00:00:00.000Z";

/** 轻量未读计数（按会话 count，不拉全量消息） */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ total: 0, byChat: {} });
    }

    const db = createAdminClient();
    const userId = user.id;

    const { data: chats, error: chatsError } = await db
      .from("chats")
      .select("id")
      .or(`parent_id.eq.${userId},tutor_id.eq.${userId}`);

    if (chatsError) throw chatsError;
    if (!chats?.length) {
      return NextResponse.json({ total: 0, byChat: {} });
    }

    const chatIds = chats.map((c) => c.id);

    const { data: participants, error: partError } = await db
      .from("chat_participants")
      .select("chat_id, last_read_at")
      .eq("user_id", userId)
      .in("chat_id", chatIds);

    if (partError) throw partError;

    const readMap = new Map(
      (participants || []).map((p) => [p.chat_id, p.last_read_at ?? EPOCH])
    );

    const countResults = await Promise.all(
      chatIds.map(async (chatId) => {
        const lastRead = readMap.get(chatId) ?? EPOCH;
        const { count, error } = await db
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("chat_id", chatId)
          .neq("sender_id", userId)
          .gt("created_at", lastRead);

        if (error) {
          console.warn("unread count chat", chatId, error.message);
          return [chatId, 0] as const;
        }
        return [chatId, count ?? 0] as const;
      })
    );

    const byChat: Record<string, number> = {};
    let total = 0;
    for (const [chatId, n] of countResults) {
      if (n > 0) byChat[chatId] = n;
      total += n;
    }

    const { data: supportRows } = await db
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

    return NextResponse.json({ total, byChat });
  } catch (err) {
    console.error("GET /api/messages/unread-count:", err);
    return NextResponse.json({ total: 0, byChat: {} });
  }
}
