import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestOfflinePayment } from "@/lib/platform/manual-payment";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;
    const { user } = auth;
    const { id } = await params;

    const db = createAdminClient();
    const result = await requestOfflinePayment(db, id, user.id);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await db.from("admin_logs").insert({
      admin_id: user.id,
      action: "request_offline_payment",
      target_type: "support_conversations",
      target_id: id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST request-payment:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
