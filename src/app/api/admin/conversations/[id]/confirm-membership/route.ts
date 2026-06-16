import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { confirmMembershipPayment } from "@/lib/platform/membership-upgrade";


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
    const { adminNote } = body as { adminNote?: string };

    const db = createAdminClient();
    const result = await confirmMembershipPayment(db, id, user.id, { adminNote });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await db.from("admin_logs").insert({
      admin_id: user.id,
      action: "confirm_membership_payment",
      target_type: "support_conversations",
      target_id: id,
      details: { expiresAt: result.expiresAt },
    });

    return NextResponse.json({ success: true, expiresAt: result.expiresAt });
  } catch (err) {
    console.error("POST confirm-membership:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
