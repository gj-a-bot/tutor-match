import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };

/** 删除异常/测试客服撮合会话（含关联消息与聊天） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const { id } = await params;
    const db = createAdminClient();

    const { data: conv, error: findErr } = await db
      .from("support_conversations")
      .select("id,chat_id,user_id,related_tutor_id,matched_tutor_id,order_id")
      .eq("id", id)
      .maybeSingle();

    if (findErr || !conv) {
      return NextResponse.json({ error: "会话不存在" }, { status: 404 });
    }

    if (conv.order_id) {
      return NextResponse.json(
        { error: "已关联订单的会话不可删除，请联系技术处理" },
        { status: 400 }
      );
    }

    const chatId = conv.chat_id;

    if (chatId) {
      await db.from("messages").delete().eq("chat_id", chatId);
      await db.from("chat_participants").delete().eq("chat_id", chatId);
      await db.from("chats").delete().eq("id", chatId);
    }

    await db.from("admin_assignments").delete().eq("conversation_id", id);
    const { error: delErr } = await db
      .from("support_conversations")
      .delete()
      .eq("id", id);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/admin/conversations/[id]:", err);
    return NextResponse.json({ error: "删除失败" }, { status: 500 });
  }
}
