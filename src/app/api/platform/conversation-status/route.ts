import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 根据 chat_id 查询关联客服会话的付款状态（家长端展示） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const chatId = new URL(request.url).searchParams.get("chatId");
    if (!chatId) {
      return NextResponse.json({ error: "缺少 chatId" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("support_conversations")
      .select(
        "id,intent,summary,payment_status,match_amount,match_schedule,match_teaching_mode,order_id"
      )
      .eq("chat_id", chatId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ conversation: data });
  } catch (err) {
    console.error("GET conversation-status:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
