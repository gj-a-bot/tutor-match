import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;

  const { id } = await params;
  const db = createAdminClient();

  const { data: request, error } = await db
    .from("parent_requests")
    .select(
      "id,user_id,subject,grade,region,teaching_mode,budget_min,budget_max,lesson_frequency,lesson_hours,lesson_frequency_text,expected_duration_text,detailed_address,expected_duration,duration_weeks,duration_type,hourly_rate,estimated_total_price,platform_service_fee,tutor_expected_income,start_date,end_date,schedule,description,status,created_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !request) {
    return NextResponse.json({ error: "需求不存在" }, { status: 404 });
  }

  const { data: profile } = await db
    .from("profiles")
    .select("id,email,phone,wechat,qq,display_name,role")
    .eq("id", request.user_id)
    .maybeSingle();

  return NextResponse.json({
    request,
    contact: profile
      ? {
          email: profile.email,
          phone: profile.phone,
          wechat: profile.wechat,
          qq: profile.qq,
          displayName: profile.display_name,
        }
      : null,
  });
}
