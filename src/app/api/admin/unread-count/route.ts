import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

/** 管理员全局未读：客服消息 + 待审内容 + 待审投递 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const db = createAdminClient();

    const [
      supportRes,
      tutorsRes,
      requestsRes,
      appsRes,
      unlockRes,
    ] = await Promise.all([
      db
        .from("support_conversations")
        .select("unread_count_admin")
        .neq("status", "closed")
        .gt("unread_count_admin", 0),
      db
        .from("tutor_profiles")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      db
        .from("parent_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      db
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      db
        .from("unlock_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);

    const supportMessages = (supportRes.data ?? []).reduce(
      (sum, r) => sum + (r.unread_count_admin ?? 0),
      0
    );
    const pendingTutors = tutorsRes.count ?? 0;
    const pendingRequests = requestsRes.count ?? 0;
    const pendingApplications = appsRes.count ?? 0;
    const pendingUnlocks = unlockRes.count ?? 0;

    const reviewTotal = pendingTutors + pendingRequests + pendingApplications + pendingUnlocks;

    return NextResponse.json({
      supportMessages,
      pendingTutors,
      pendingRequests,
      pendingApplications,
      pendingUnlocks,
      reviewTotal,
      total: supportMessages + reviewTotal,
    });
  } catch (err) {
    console.error("GET /api/admin/unread-count:", err);
    return NextResponse.json({
      supportMessages: 0,
      pendingTutors: 0,
      pendingRequests: 0,
      pendingApplications: 0,
      pendingUnlocks: 0,
      reviewTotal: 0,
      total: 0,
    });
  }
}
