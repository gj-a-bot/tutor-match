import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { findMatchingTutors } from "@/lib/ai/matching";
import {
  buildChildMatchContext,
  fetchParentMatchRequests,
} from "@/lib/ai/match-context";
import {
  AI_VIP_REQUIRED_CODE,
  AI_VIP_REQUIRED_MESSAGE,
  canUseAiPartner,
} from "@/lib/ai/access";

async function requireAiAccess(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, parent_membership, vip_expires_at, is_banned, ban_until, org_verified")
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

/** POST: 根据家长描述的孩子情况，智能匹配学长 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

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
    const {
      subject,
      requestId,
      childDescription,
      budgetMin,
      budgetMax,
      teachingMode,
    } = body as {
      subject?: string;
      requestId?: string;
      childDescription?: string;
      budgetMin?: number;
      budgetMax?: number;
      teachingMode?: string;
    };

    if (!subject) {
      return NextResponse.json({ error: "请指定学科" }, { status: 400 });
    }

    const childContext = await buildChildMatchContext({
      supabase,
      userId: user.id,
      subject,
      requestId,
      childDescription,
      budgetMin,
      budgetMax,
      teachingMode,
    });

    if (!childContext.childDescription.trim()) {
      return NextResponse.json(
        {
          error: "请先描述孩子情况，或选择一条已发布的需求作为匹配依据",
          code: "MATCH_CONTEXT_REQUIRED",
        },
        { status: 400 }
      );
    }

    const { data: abilityProfile } = await supabase
      .from("student_ability_profiles")
      .select("id")
      .eq("student_user_id", user.id)
      .eq("subject", subject)
      .maybeSingle();

    const { tutors: recommended, summary } = await findMatchingTutors({
      supabase,
      userId: user.id,
      childContext,
    });

    if (recommended.length === 0) {
      return NextResponse.json({
        recommendation: null,
        matchSummary: summary,
        childContext: {
          grade: childContext.grade,
          hasAbilityProfile: Boolean(abilityProfile),
        },
        message: "暂未找到匹配的学长，可调整描述或试试其他学科",
      });
    }

    const admin = createAdminClient();
    const { data: saved, error } = await admin
      .from("ai_match_recommendations")
      .insert({
        student_user_id: user.id,
        parent_user_id: user.id,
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

    return NextResponse.json({
      recommendation: saved,
      matchSummary: summary,
      childContext: {
        grade: childContext.grade,
        requestId: childContext.requestId,
        hasAbilityProfile: Boolean(abilityProfile),
      },
    });
  } catch (err) {
    console.error("POST /api/ai/match/recommend:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

/** GET: 历史推荐 + 可关联的需求列表 */
export async function GET(request: Request) {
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

    const url = new URL(request.url);
    const subject = url.searchParams.get("subject") ?? undefined;

    const [recRes, requests] = await Promise.all([
      supabase
        .from("ai_match_recommendations")
        .select(
          "id, subject, recommended_tutors, match_count, status, created_at, expires_at"
        )
        .eq("student_user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
      fetchParentMatchRequests(supabase, user.id, subject),
    ]);

    if (recRes.error) {
      return NextResponse.json({ error: recRes.error.message }, { status: 500 });
    }

    return NextResponse.json({
      recommendations: recRes.data ?? [],
      requests,
    });
  } catch (err) {
    console.error("GET /api/ai/match/recommend:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
