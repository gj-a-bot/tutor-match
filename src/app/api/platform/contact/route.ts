import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import { isVipParent } from "@/lib/platform/membership";
import { openSupportSession } from "@/lib/platform/support-flow";
import { getSupportMessagesPath } from "@/lib/chat/support-hub";
import { buildContactTutorSystemMessage } from "@/lib/chat/contact-intent";
import { assertRequestAllowsContact } from "@/lib/platform/dispatch";
import { isContactDisabledForTutor } from "@/lib/platform/tutor-status";
import type { SupportIntent } from "@/types/platform";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const profile = await fetchProfileOnce(supabase, user.id);
    if (!profile) {
      return NextResponse.json({ error: "无法加载账号信息" }, { status: 400 });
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

    if (intent === "contact_tutor" && profile.role === "parent" && !isVipParent(profile)) {
      return NextResponse.json(
        {
          error: "普通会员仅可查看主动投递的学习伙伴。升级 VIP 后可主动联系并由客服撮合。",
          code: "VIP_REQUIRED",
        },
        { status: 403 }
      );
    }

    let systemMessage: { content: string; messageType: string; metadata?: Record<string, unknown> } | undefined;

    if (relatedRequestId) {
      const check = await assertRequestAllowsContact(supabase, relatedRequestId);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }

    if (intent === "contact_tutor" && relatedTutorId && profile.role === "parent") {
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
