import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const db = createAdminClient();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const isoDay = startOfDay.toISOString();
    const activeSince = new Date(Date.now() - 15 * 60 * 1000).toISOString();

    const [pendingRes, dealsRes, activeRes] = await Promise.all([
      db
        .from("support_conversations")
        .select("id", { count: "exact", head: true })
        .eq("cs_status", "pending"),
      db
        .from("support_conversations")
        .select("id", { count: "exact", head: true })
        .eq("payment_status", "payment_confirmed")
        .gte("payment_confirmed_at", isoDay),
      db
        .from("support_conversations")
        .select("id", { count: "exact", head: true })
        .gte("last_message_at", activeSince),
    ]);

    return NextResponse.json({
      pendingToday: pendingRes.count ?? 0,
      dealsToday: dealsRes.count ?? 0,
      onlineUsers: activeRes.count ?? 0,
    });
  } catch (err) {
    console.error("GET admin support stats:", err);
    return NextResponse.json(
      { pendingToday: 0, dealsToday: 0, onlineUsers: 0 },
      { status: 500 }
    );
  }
}
