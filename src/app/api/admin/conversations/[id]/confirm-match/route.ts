import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { confirmMatchDetails } from "@/lib/platform/manual-payment";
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

    const body = await request.json();
    const { tutorId, amount, lessonCount, schedule, teachingMode, notes } = body as {
      tutorId: string;
      amount: number;
      lessonCount?: number;
      schedule: string;
      teachingMode: TeachingMode;
      notes?: string;
    };

    const db = createAdminClient();

    const { data: conv } = await db
      .from("support_conversations")
      .select("related_tutor_id,matched_tutor_id")
      .eq("id", id)
      .single();

    const resolvedTutorId =
      tutorId || conv?.matched_tutor_id || conv?.related_tutor_id;

    if (!resolvedTutorId || !amount || !schedule || !teachingMode) {
      return NextResponse.json(
        { error: "请填写金额与时间安排；会话需已关联学习伙伴（家长联系时已自动带入）" },
        { status: 400 }
      );
    }

    const result = await confirmMatchDetails(db, {
      conversationId: id,
      adminId: user.id,
      tutorId: resolvedTutorId,
      amount: Number(amount),
      lessonCount,
      schedule,
      teachingMode,
      notes,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await db.from("admin_logs").insert({
      admin_id: user.id,
      action: "confirm_match",
      target_type: "support_conversations",
      target_id: id,
      details: { tutorId: resolvedTutorId, amount, schedule, teachingMode },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST confirm-match:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
