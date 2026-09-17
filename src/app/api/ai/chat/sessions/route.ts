import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkDailyQuota } from "@/lib/ai/cost-control";
import {
  AI_VIP_REQUIRED_CODE,
  AI_VIP_REQUIRED_MESSAGE,
  canUseAiPartner,
} from "@/lib/ai/access";

function mapAiDbError(message: string): string {
  if (
    /ai_chat_sessions/i.test(message) &&
    (/does not exist/i.test(message) || /schema cache/i.test(message))
  ) {
    return "AI 对话表尚未创建，请在 Supabase SQL Editor 执行 supabase/migrations/017_ai_learning_partner.sql";
  }
  if (/row-level security/i.test(message)) {
    return "创建对话权限不足，请联系管理员检查数据库策略";
  }
  return message;
}

/** GET: 列出当前用户的 AI 对话会话 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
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
      .select("id, role, parent_membership, vip_expires_at, is_banned, ban_until, org_verified")
      .eq("id", user.id)
      .single();

    const { data: sessions, error } = await supabase
      .from("ai_chat_sessions")
      .select("id, subject, grade, title, message_count, total_tokens, last_message_at, created_at")
      .eq("user_id", user.id)
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        { error: mapAiDbError(error.message) },
        { status: 500 }
      );
    }

    const quota = profile
      ? await checkDailyQuota(supabase, profile)
      : { allowed: true, remaining: 10, limit: 10 };

    const aiAccess = canUseAiPartner(profile);

    return NextResponse.json({
      sessions: sessions ?? [],
      quota: {
        remaining: quota.remaining,
        limit: quota.limit,
        allowed: quota.allowed && aiAccess,
      },
      aiAccess,
    });
  } catch (err) {
    console.error("GET /api/ai/chat/sessions:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

/** POST: 创建新的 AI 对话会话 */
export async function POST(request: Request) {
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
      .select("id, role, display_name, parent_membership, vip_expires_at, is_banned, ban_until, org_verified")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "账号信息加载失败" }, { status: 400 });
    }
    if (profile.role === "tutor") {
      return NextResponse.json(
        { error: "学习伙伴功能仅面向 VIP 家长" },
        { status: 403 }
      );
    }
    if (!canUseAiPartner(profile)) {
      return NextResponse.json(
        { error: AI_VIP_REQUIRED_MESSAGE, code: AI_VIP_REQUIRED_CODE },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { subject, grade, title } = body as {
      subject?: string;
      grade?: string;
      title?: string;
    };

    if (!subject) {
      return NextResponse.json({ error: "请选择学科" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: session, error } = await admin
      .from("ai_chat_sessions")
      .insert({
        user_id: user.id,
        subject,
        grade: grade ?? null,
        title: title ?? `${subject}答疑`,
      })
      .select("id, subject, grade, title, message_count, created_at")
      .single();

    if (error) {
      console.error("POST /api/ai/chat/sessions insert:", error.message);
      return NextResponse.json(
        { error: mapAiDbError(error.message) },
        { status: 500 }
      );
    }

    return NextResponse.json({ session });
  } catch (err) {
    console.error("POST /api/ai/chat/sessions:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
