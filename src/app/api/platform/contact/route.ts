import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import {
  checkParentContactTutor,
  applyParentContactDeduction,
} from "@/lib/platform/parent-contact-quota";
import { openSupportSession } from "@/lib/platform/support-flow";
import { getSupportMessagesPath } from "@/lib/chat/support-hub";
import { buildContactTutorSystemMessage } from "@/lib/chat/contact-intent";
import { ensureParentMonthlyContactQuota } from "@/lib/platform/parent-limits";
import { assertRequestAllowsContact } from "@/lib/platform/dispatch";
import { isContactDisabledForTutor } from "@/lib/platform/tutor-status";
import type { SupportIntent } from "@/types/platform";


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

    let profile = await fetchProfileOnce(supabase, user.id);
    if (!profile) {
      return NextResponse.json({ error: "无法加载账号信息" }, { status: 400 });
    }

    if (profile.role === "parent") {
      profile = await ensureParentMonthlyContactQuota(supabase, profile);
    }

    const body = await request.json();
    const {
      intent,
      relatedTutorId,
      relatedRequestId,
      relatedApplicationId,
      summary,
      userMessage,
    } = body as {
      intent?: SupportIntent;
      relatedTutorId?: string;
      relatedRequestId?: string;
      relatedApplicationId?: string;
      summary?: string;
      userMessage?: string;
    };

    if (!intent) {
      return NextResponse.json({ error: "缺少联系意图" }, { status: 400 });
    }

    let systemMessage: { content: string; messageType: string; metadata?: Record<string, unknown> } | undefined;
    let contactCheck: Extract<
      Awaited<ReturnType<typeof checkParentContactTutor>>,
      { ok: true }
    > | null = null;

    if (relatedRequestId) {
      const check = await assertRequestAllowsContact(supabase, relatedRequestId);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }

    if (intent === "contact_tutor" && relatedTutorId && profile.role === "parent") {
      const check = await checkParentContactTutor(
        supabase,
        profile,
        relatedTutorId
      );
      if (!check.ok) {
        return NextResponse.json(
          { error: check.message, code: check.code },
          { status: 403 }
        );
      }
      contactCheck = check;

      const { data: tutorRow } = await supabase
        .from("tutor_profiles")
        .select(
          "current_status,active_order_count,max_concurrent_orders,is_suspended"
        )
        .eq("user_id", relatedTutorId)
        .maybeSingle();

      if (tutorRow && isContactDisabledForTutor(tutorRow as never)) {
        return NextResponse.json(
          { error: "该学习伙伴当前忙碌，暂无法联系，请选择其他伙伴或由客服推荐" },
          { status: 400 }
        );
      }

      const built = await buildContactTutorSystemMessage(supabase, {
        parentId: user.id,
        tutorUserId: relatedTutorId,
        requestId: relatedRequestId,
        applicationId: relatedApplicationId,
      });
      systemMessage = {
        content: built.content,
        messageType: built.messageType,
        metadata: built.metadata,
      };
    }

    const result = await openSupportSession(supabase, {
      userId: user.id,
      userRole: profile.role,
      intent,
      relatedTutorId,
      relatedRequestId,
      relatedApplicationId,
      summary,
      systemMessage,
      userMessage,
    });

    if (result.error || !result.session?.chatId) {
      return NextResponse.json({ error: result.error ?? "接入客服失败" }, { status: 400 });
    }

    if (contactCheck) {
      await applyParentContactDeduction(supabase, user.id, contactCheck);
    }

    return NextResponse.json({
      conversationId: result.session.conversationId,
      chatId: result.session.chatId,
      redirect: getSupportMessagesPath(result.session.chatId),
    });
  } catch (err) {
    console.error("POST /api/platform/contact:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
