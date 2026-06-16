import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { confirmPaymentAndCreateOrder } from "@/lib/platform/manual-payment";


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
    const { paymentMethod, paymentReference, adminNote } = body as {
      paymentMethod?: string;
      paymentReference?: string;
      adminNote?: string;
    };

    const db = createAdminClient();
    const result = await confirmPaymentAndCreateOrder(db, id, user.id, {
      paymentMethod,
      paymentReference,
      adminNote,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await db.from("admin_logs").insert({
      admin_id: user.id,
      action: "confirm_offline_payment",
      target_type: "support_conversations",
      target_id: id,
      details: { orderId: result.orderId },
    });

    return NextResponse.json({ success: true, orderId: result.orderId });
  } catch (err) {
    console.error("POST confirm-payment:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
