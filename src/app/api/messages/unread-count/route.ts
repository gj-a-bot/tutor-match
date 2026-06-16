import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { computeUserUnread } from "@/lib/chat/unread";
import { countParentUnreadApplications } from "@/lib/platform/parent-application-unread";
import { normalizeUnreadCount } from "@/lib/unread/normalize-count";

/** 轻量未读计数（消息 + 家长未读投递） */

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
      return NextResponse.json({ total: 0, byChat: {}, parentApplications: 0 });
    }

    const db = tryCreateAdminClient() ?? supabase;
    const { total, byChat } = await computeUserUnread(db, user.id);

    const { data: profile } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    let parentApplications = 0;
    if (profile?.role === "parent") {
      parentApplications = await countParentUnreadApplications(db, user.id);
    }

    return NextResponse.json({
      total: normalizeUnreadCount(total),
      byChat,
      parentApplications: normalizeUnreadCount(parentApplications),
    });
  } catch (err) {
    console.error("GET /api/messages/unread-count:", err);
    return NextResponse.json({ total: 0, byChat: {}, parentApplications: 0 });
  }
}
