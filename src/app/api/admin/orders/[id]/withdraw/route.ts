import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminWithdrawOrder } from "@/lib/platform/admin-withdraw";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const body = await request.json().catch(() => ({}));
    const { note, withdrawRequest } = body as { note?: string; withdrawRequest?: boolean };

    const db = createAdminClient();
    const result = await adminWithdrawOrder(db, params.id, {
      adminId: auth.user.id,
      note,
      skipRequest: withdrawRequest === false,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/admin/orders/[id]/withdraw:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
