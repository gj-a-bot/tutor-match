import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { ADMIN_PAGE_SIZE } from "@/lib/constants/pagination";
import { REQUEST_BROWSE_SELECT } from "@/lib/platform/request-lifecycle";

/** 管理员查看可撤单的需求列表（含已展示在找需求页的） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(sp.get("page") || "1", 10));
    const showWithdrawn = sp.get("withdrawn") === "1";
    const from = (page - 1) * ADMIN_PAGE_SIZE;

    const db = createAdminClient();
    let query = db
      .from("parent_requests")
      .select(REQUEST_BROWSE_SELECT + ",admin_withdrawn_at,admin_withdrawn_by,admin_withdraw_note", {
        count: "exact",
      })
      .eq("status", "approved")
      .order("created_at", { ascending: false });

    if (showWithdrawn) {
      query = query.not("admin_withdrawn_at", "is", null);
    } else {
      query = query.is("admin_withdrawn_at", null);
    }

    const lifecycle = sp.get("lifecycle");
    if (lifecycle && lifecycle !== "all") {
      query = query.eq("lifecycle_status", lifecycle);
    }

    const q = sp.get("q");
    if (q) {
      query = query.or(
        `subject.ilike.%${q}%,description.ilike.%${q}%,grade.ilike.%${q}%`
      );
    }

    const { data, count, error } = await query.range(from, from + ADMIN_PAGE_SIZE - 1);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const totalPages = Math.ceil((count || 0) / ADMIN_PAGE_SIZE);

    return NextResponse.json({
      requests: data ?? [],
      page,
      totalPages,
      hasMore: page < totalPages,
    });
  } catch (err) {
    console.error("GET /api/admin/requests:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
