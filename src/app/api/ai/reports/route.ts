import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isVipParent } from "@/lib/platform/membership";

/** GET: 获取学习进展报告列表（VIP 家长专属） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    // 获取 profile 并检查 VIP
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role, parent_membership, vip_expires_at, is_banned, ban_until, org_verified")
      .eq("id", user.id)
      .single();

    if (!profile || !isVipParent(profile as import("@/types/database").Profile)) {
      return NextResponse.json(
        { error: "学习进展报告为 VIP 专属功能", code: "VIP_REQUIRED" },
        { status: 403 }
      );
    }

    const url = new URL(request.url);
    const studentUserId = url.searchParams.get("student_id");

    let query = supabase
      .from("learning_progress_reports")
      .select("*")
      .eq("parent_user_id", user.id)
      .order("period_start", { ascending: false })
      .limit(20);

    if (studentUserId) {
      query = query.eq("student_user_id", studentUserId);
    }

    const { data: reports, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ reports: reports ?? [] });
  } catch (err) {
    console.error("GET /api/ai/reports:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
