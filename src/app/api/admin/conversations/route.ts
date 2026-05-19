import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const db = createAdminClient();
    const { data, error } = await db
      .from("support_conversations")
      .select(
        "id,user_id,intent,status,payment_status,match_amount,match_schedule,matched_tutor_id,related_tutor_id,chat_id,order_id,summary,created_at,updated_at,profiles:user_id(display_name,email)"
      )
      .in("status", ["open", "assigned"])
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ conversations: data ?? [] });
  } catch (err) {
    console.error("GET /api/admin/conversations:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
