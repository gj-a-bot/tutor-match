import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() || "";
    const role = url.searchParams.get("role") || "all";
    const csStatus = url.searchParams.get("csStatus") || "all";

    const db = createAdminClient();
    let query = db
      .from("support_conversations")
      .select(
        "id,user_id,intent,status,cs_status,last_message,last_message_at,unread_count_admin,priority,related_tutor_id,related_request_id,chat_id,summary,profiles:user_id(id,display_name,avatar_url,role,email)"
      )
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .limit(80);

    if (csStatus !== "all") {
      query = query.eq("cs_status", csStatus);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let list = data ?? [];

    if (role !== "all") {
      list = list.filter((row) => {
        const p = row.profiles as { role?: string } | null;
        return p?.role === role;
      });
    }

    if (q) {
      const lower = q.toLowerCase();
      list = list.filter((row) => {
        const p = row.profiles as { display_name?: string; email?: string } | null;
        const name = (p?.display_name || p?.email || "").toLowerCase();
        return name.includes(lower) || row.user_id.includes(lower);
      });
    }

    // 同一用户只显示一条会话（取最近活跃）
    const byUser = new Map<string, (typeof list)[0]>();
    for (const row of list) {
      const existing = byUser.get(row.user_id);
      if (!existing) {
        byUser.set(row.user_id, row);
        continue;
      }
      const ta = row.last_message_at ? new Date(row.last_message_at).getTime() : 0;
      const tb = existing.last_message_at
        ? new Date(existing.last_message_at).getTime()
        : 0;
      if (ta >= tb) {
        byUser.set(row.user_id, row);
      }
    }
    list = Array.from(byUser.values()).sort((a, b) => {
      const ta = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
      const tb = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
      return tb - ta;
    });

    return NextResponse.json({ conversations: list });
  } catch (err) {
    console.error("GET admin support conversations:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
