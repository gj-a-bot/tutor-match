import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const db = createAdminClient();
    const { data, error } = await db
      .from("orders")
      .select(
        "id,parent_id,tutor_id,amount,platform_fee,tutor_income,status,escrow_status,is_trial,information_fee_amount,trial_unsatisfied_settled_at,trial_outcome,trial_platform_retention,trial_parent_refund,lesson_count,payment_method,payment_confirmed_at,settled_at,created_at,updated_at"
      )
      .is("admin_withdrawn_at", null)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ orders: data ?? [] });
  } catch (err) {
    console.error("GET /api/admin/orders:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
