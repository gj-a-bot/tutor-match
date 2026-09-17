import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  AI_VIP_REQUIRED_CODE,
  AI_VIP_REQUIRED_MESSAGE,
  canUseAiPartner,
} from "@/lib/ai/access";

/** GET: 获取当前学生的能力画像（所有学科） */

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

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, parent_membership, vip_expires_at, is_banned, ban_until, org_verified")
      .eq("id", user.id)
      .single();

    if (!canUseAiPartner(profile)) {
      return NextResponse.json(
        { error: AI_VIP_REQUIRED_MESSAGE, code: AI_VIP_REQUIRED_CODE },
        { status: 403 }
      );
    }

    const url = new URL(request.url);
    const subject = url.searchParams.get("subject");

    let query = supabase
      .from("student_ability_profiles")
      .select("*")
      .eq("student_user_id", user.id)
      .order("last_analyzed_at", { ascending: false });

    if (subject) {
      query = query.eq("subject", subject);
    }

    const { data: profiles, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ profiles: profiles ?? [] });
  } catch (err) {
    console.error("GET /api/ai/ability/profile:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
