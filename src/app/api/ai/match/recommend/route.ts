import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { findMatchingTutors } from "@/lib/ai/matching";
import {
  AI_VIP_REQUIRED_CODE,
  AI_VIP_REQUIRED_MESSAGE,
  canUseAiPartner,
} from "@/lib/ai/access";

async function requireAiAccess(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, parent_membership, vip_expires_at, is_banned, ban_until")
    .eq("id", userId)
    .single();

  if (!canUseAiPartner(profile)) {
    return NextResponse.json(
      { error: AI_VIP_REQUIRED_MESSAGE, code: AI_VIP_REQUIRED_CODE },
      { status: 403 }
    );
  }

  return null;
}

/** POST: 触发智能匹配推荐 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const denied = await requireAiAccess(supabase, user.id);
    if (denied) return denied;

    const body = await request.json();
    const { subject, budgetMin, budgetMax, teachingMode } = body as {
      subject?: string;
      budgetMin?: number;
      budgetMax?: number;
      teachingMode?: string;
    };

    if (!subject) {
      return NextResponse.json({ error: "请指定学科" }, { status: 400 });
    }

    // 检查是否有能力画像
    const { data: abilityProfile } = await supabase
      .from("student_ability_profiles")
      .select("id")
      .eq("student_user_id", user.id)
      .eq("subject", subject)
      .maybeSingle();

    // 执行匹配
    const recommended = await findMatchingTutors({
      supabase,
      userId: user.id,
      subject,
      budgetMin,
      budgetMax,
      teachingMode,
    });

    if (recommended.length === 0) {
      return NextResponse.json({
        recommendation: null,
        message: "暂未找到匹配的学长，试试其他学科或稍后再看",
      });
    }

    // 保存推荐记录
    const { data: saved, error } = await supabase
      .from("ai_match_recommendations")
      .insert({
        student_user_id: user.id,
        ability_profile_id: abilityProfile?.id ?? null,
        subject,
        recommended_tutors: recommended,
        match_count: recommended.length,
      })
      .select("id, subject, recommended_tutors, match_count, created_at, expires_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ recommendation: saved });
  } catch (err) {
    console.error("POST /api/ai/match/recommend:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

/** GET: 获取历史推荐列表 */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const denied = await requireAiAccess(supabase, user.id);
    if (denied) return denied;

    const { data: recommendations, error } = await supabase
      .from("ai_match_recommendations")
      .select("id, subject, recommended_tutors, match_count, status, created_at, expires_at")
      .eq("student_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ recommendations: recommendations ?? [] });
  } catch (err) {
    console.error("GET /api/ai/match/recommend:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
