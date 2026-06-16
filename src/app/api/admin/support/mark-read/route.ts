import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { markAllChatsAsReadForUser } from "@/lib/chat/unread";

/** 客服进入工作台时清零未读 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST() {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const adminId = auth.user.id;
    const db = createAdminClient();

    await markAllChatsAsReadForUser(db, adminId, {
      clearSupportUserUnread: false,
    });

    await db
      .from("support_conversations")
      .update({ unread_count_admin: 0 })
      .neq("status", "closed");

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/admin/support/mark-read:", err);
    return NextResponse.json({ error: "标记已读失败" }, { status: 500 });
  }
}
