import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import { getOrCreateSupportSession, getSupportMessagesPath } from "@/lib/chat/support-hub";

/** 获取当前用户唯一客服会话（无则创建） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const profile = await fetchProfileOnce(supabase, user.id);
    if (!profile || profile.role === "admin") {
      return NextResponse.json({ error: "无效账号" }, { status: 400 });
    }

    const result = await getOrCreateSupportSession(supabase, {
      userId: user.id,
      userRole: profile.role,
      intent: "general",
    });

    if (result.error || !result.session) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const { data: conv } = await supabase
      .from("support_conversations")
      .select("id,chat_id,cs_status,last_message,unread_count_user")
      .eq("id", result.session.conversationId)
      .single();

    return NextResponse.json({
      conversation: conv,
      chatId: result.session.chatId,
      redirect: getSupportMessagesPath(result.session.chatId),
    });
  } catch (err) {
    console.error("GET /api/support/session:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
