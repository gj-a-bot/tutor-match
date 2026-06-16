import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPaymentGuideQuick } from "@/lib/platform/manual-payment";
import type { TeachingMode } from "@/types/database";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;
    const { user } = auth;
    const { id } = await params;

    const body = await request.json().catch(() => ({}));
    const { amount, schedule, teachingMode, lessonCount } = body as {
      amount?: number;
      schedule?: string;
      teachingMode?: TeachingMode;
      lessonCount?: number;
    };

    const db = createAdminClient();

    const { data: conv } = await db
      .from("support_conversations")
      .select(
        "id,matched_tutor_id,related_tutor_id,related_request_id,match_amount,match_schedule,match_teaching_mode,match_lesson_count"
      )
      .eq("id", id)
      .single();

    if (!conv) {
      return NextResponse.json({ error: "会话不存在" }, { status: 404 });
    }

    const tutorId = conv.matched_tutor_id ?? conv.related_tutor_id;
    if (!tutorId) {
      return NextResponse.json({ error: "未关联学习伙伴" }, { status: 400 });
    }

    let requestAlreadyAssigned = false;
    if (conv.related_request_id) {
      const { data: req } = await db
        .from("parent_requests")
        .select("assigned_tutor_user_id,schedule,teaching_mode,estimated_total_price")
        .eq("id", conv.related_request_id)
        .maybeSingle();
      requestAlreadyAssigned = Boolean(req?.assigned_tutor_user_id);
    }

    const resolvedAmount =
      Number(amount) ||
      Number(conv.match_amount) ||
      0;
    const resolvedSchedule =
      schedule?.trim() ||
      conv.match_schedule?.trim() ||
      "按需求约定时间上课";

    if (!resolvedAmount || resolvedAmount <= 0) {
      return NextResponse.json({ error: "请填写成交金额" }, { status: 400 });
    }

    const result = await sendPaymentGuideQuick(db, {
      conversationId: id,
      adminId: user.id,
      tutorId,
      amount: resolvedAmount,
      schedule: resolvedSchedule,
      teachingMode: teachingMode ?? (conv.match_teaching_mode as TeachingMode) ?? "both",
      lessonCount: lessonCount ?? conv.match_lesson_count ?? 1,
      requestId: conv.related_request_id,
      requestAlreadyAssigned,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await db.from("admin_logs").insert({
      admin_id: user.id,
      action: "send_payment_guide",
      target_type: "support_conversations",
      target_id: id,
      details: { amount: resolvedAmount },
    });

    return NextResponse.json({
      success: true,
      alreadySent: (result as { alreadySent?: boolean }).alreadySent ?? false,
    });
  } catch (err) {
    console.error("POST send-payment-guide:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
