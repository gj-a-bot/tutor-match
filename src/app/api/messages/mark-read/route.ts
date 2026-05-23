import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { markAllChatsAsReadForUser } from "@/lib/chat/unread";

/** 用户进入消息页时清零未读（底部 Tab 红点） */
export async function POST() {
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

    await markAllChatsAsReadForUser(createAdminClient(), user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/messages/mark-read:", err);
    return NextResponse.json({ error: "标记已读失败" }, { status: 500 });
  }
}
