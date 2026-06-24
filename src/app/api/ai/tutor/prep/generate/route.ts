import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUsePrepAssistant } from "@/lib/ai/access";
import { generatePrepContent } from "@/lib/ai/prep-assistant";
import { getTutorPrepAccess } from "@/lib/ai/tutor-prep-access";
import {
  isMimoApiKeyConfigured,
  mapAiServiceError,
} from "@/lib/ai/ai-service-errors";
import { rateLimitOrResponse } from "@/lib/security/rate-limit";
import { isSameOriginRequest } from "@/lib/security/origin-check";
import type { PrepGenerateInput } from "@/types/ai";

/** 大学生备课助手：一次性生成结构化教案 */

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

function validateInput(body: Partial<PrepGenerateInput>): string | null {
  const grade = body.grade?.trim() ?? "";
  const subject = body.subject?.trim() ?? "";
  const topic = body.topic?.trim() ?? "";
  if (!grade) return "请选择或填写年级";
  if (!subject) return "请选择科目";
  if (!topic) return "请填写章节或知识点";
  if (topic.length > 200) return "知识点描述不能超过 200 字";
  return null;
}

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json({ error: "非法请求来源" }, { status: 403 });
    }

    const limited = rateLimitOrResponse(request, {
      scope: "ai:tutor-prep",
      limit: 20,
      windowMs: 60 * 60 * 1000,
    });
    if (limited) return limited;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role, is_banned, ban_until")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json({ error: "账号信息加载失败" }, { status: 400 });
    }

    if (!canUsePrepAssistant(profile)) {
      return NextResponse.json(
        { error: "小优备课仅面向大学生家教", code: "PREP_TUTOR_ONLY" },
        { status: 403 }
      );
    }

    if (!isMimoApiKeyConfigured()) {
      return NextResponse.json(
        {
          error:
            "小优尚未配置。请在 .env.local 添加 MIMO_API_KEY，保存后重启开发服务器",
          code: "AI_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as Partial<PrepGenerateInput>;
    const validationError = validateInput(body);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const input: PrepGenerateInput = {
      grade: body.grade!.trim(),
      subject: body.subject!.trim(),
      topic: body.topic!.trim(),
    };

    const perUserLimit = rateLimitOrResponse(request, {
      scope: "ai:tutor-prep:user",
      limit: 15,
      windowMs: 24 * 60 * 60 * 1000,
      extraKey: user.id,
    });
    if (perUserLimit) return perUserLimit;

    if (profile.role !== "admin") {
      const access = await getTutorPrepAccess(supabase, user.id);
      if (!access.allowed) {
        return NextResponse.json(
          {
            error: access.message ?? "当前不可使用小优备课",
            code: "PREP_NO_ACTIVE_ORDER",
            reason: access.reason,
          },
          { status: 403 }
        );
      }
    }

    const { result, totalTokens } = await generatePrepContent(input);

    return NextResponse.json({ result, totalTokens });
  } catch (err) {
    console.error("POST /api/ai/tutor/prep/generate:", err);
    const mapped = mapAiServiceError(err);
    return NextResponse.json(
      { error: mapped.message, code: mapped.code },
      { status: mapped.status }
    );
  }
}
