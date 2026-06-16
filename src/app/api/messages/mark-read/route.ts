import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import {
  markAllChatsAsReadForUser,
  markSingleChatAsReadForUser,
} from "@/lib/chat/unread";

/** 标记已读：传 chatId 仅清该会话；不传则清全部（兼容旧逻辑） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role === "admin") {
      return NextResponse.json({ success: true });
    }

    const db = tryCreateAdminClient() ?? supabase;
    let chatId: string | undefined;
    try {
      const body = await request.json();
      chatId = typeof body?.chatId === "string" ? body.chatId : undefined;
    } catch {
      chatId = undefined;
    }

    if (chatId) {
      await markSingleChatAsReadForUser(db, user.id, chatId);
    } else {
      await markAllChatsAsReadForUser(db, user.id);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/messages/mark-read:", err);
    return NextResponse.json({ error: "标记已读失败" }, { status: 500 });
  }
}
