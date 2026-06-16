import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/require-admin";

/** 平台担保系统后台概览 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }

    const db = createAdminClient();

    const [
      ordersRes,
      convRes,
      appsRes,
      vipRes,
      violationsRes,
      revenueRes,
    ] = await Promise.all([
      db.from("orders").select("id,status,amount,platform_fee", { count: "exact" }).limit(20),
      db.from("support_conversations").select("id,status,intent", { count: "exact" }).eq("status", "open"),
      db.from("applications").select("id,status", { count: "exact" }).eq("status", "pending"),
      db.from("profiles").select("id", { count: "exact" }).eq("parent_membership", "vip"),
      db.from("violations").select("id", { count: "exact" }).limit(10),
      db.from("platform_revenue").select("amount").limit(100),
    ]);

    const totalRevenue = (revenueRes.data || []).reduce(
      (sum, r) => sum + Number(r.amount || 0),
      0
    );

    const platformFees = (ordersRes.data || [])
      .filter((o) => o.status === "completed")
      .reduce((sum, o) => sum + Number(o.platform_fee || 0), 0);

    return NextResponse.json({
      stats: {
        openConversations: convRes.count ?? 0,
        pendingApplications: appsRes.count ?? 0,
        vipParents: vipRes.count ?? 0,
        recentOrders: ordersRes.data ?? [],
        platformFees,
        ledgerRevenue: totalRevenue,
      },
      recentViolations: violationsRes.data ?? [],
    });
  } catch (err) {
    console.error("GET /api/admin/platform:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
