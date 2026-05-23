import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { computeUserUnread } from "@/lib/chat/unread";

/** 轻量未读计数（按会话 count + 客服未读字段） */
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
    const { total, byChat } = await computeUserUnread(db, user.id);

    return NextResponse.json({ total, byChat });
  } catch (err) {
    console.error("GET /api/messages/unread-count:", err);
    return NextResponse.json({ total: 0, byChat: {} });
  }
}
