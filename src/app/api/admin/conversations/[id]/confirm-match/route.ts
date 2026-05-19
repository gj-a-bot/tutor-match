import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { confirmMatchDetails } from "@/lib/platform/manual-payment";
import type { TeachingMode } from "@/types/database";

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

    if (!tutorId || !amount || !schedule || !teachingMode) {
      return NextResponse.json({ error: "请填写完整撮合信息" }, { status: 400 });
    }

    const db = createAdminClient();
    const result = await confirmMatchDetails(db, {
      conversationId: id,
      adminId: user.id,
      tutorId,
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
      details: { tutorId, amount, schedule, teachingMode },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST confirm-match:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
