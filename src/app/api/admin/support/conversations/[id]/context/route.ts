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
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const { id } = await params;
    const db = createAdminClient();

    const { data: conv, error } = await db
      .from("support_conversations")
      .select(
        "id,user_id,intent,status,cs_status,payment_status,match_amount,match_schedule,match_lesson_count,match_teaching_mode,related_request_id,related_tutor_id,matched_tutor_id,order_id,summary,chat_id"
      )
      .eq("id", id)
      .maybeSingle();

    if (error || !conv) {
      return NextResponse.json({ error: "会话不存在" }, { status: 404 });
    }

    const { data: profile } = await db
      .from("profiles")
      .select(
        "id,display_name,avatar_url,role,email,phone,wechat,qq,parent_membership,vip_expires_at,is_banned"
      )
      .eq("id", conv.user_id)
      .maybeSingle();

    let request = null;
    if (conv.related_request_id) {
      const { data } = await db
        .from("parent_requests")
        .select(
          "id,subject,grade,child_gender,region,teaching_mode,budget_min,budget_max,hourly_rate,lesson_frequency_text,expected_duration_text,detailed_address,estimated_total_price,lifecycle_status,status"
        )
        .eq("id", conv.related_request_id)
        .maybeSingle();
      request = data;
    }

    let order = null;
    if (conv.order_id) {
      const { data } = await db
        .from("orders")
        .select("id,amount,status,lesson_count,escrow_status,created_at")
        .eq("id", conv.order_id)
        .maybeSingle();
      order = data;
    }

    let tutor = null;
    const tutorUserId = conv.matched_tutor_id ?? conv.related_tutor_id;
    if (tutorUserId) {
      const { data } = await db
        .from("tutor_profiles")
        .select("id,user_id,name,school,subjects,hourly_rate,status")
        .eq("user_id", tutorUserId)
        .maybeSingle();
      tutor = data;
    }

    let tutorProfile = null;
    if (profile?.role === "tutor") {
      const { data: tp } = await db
        .from("tutor_profiles")
        .select("name,school")
        .eq("user_id", conv.user_id)
        .maybeSingle();
      if (tp) {
        tutorProfile = tp;
      }
    }

    return NextResponse.json({
      conversation: conv,
      profile: profile
        ? {
            ...profile,
            tutor_name: tutorProfile?.name ?? null,
            tutor_school: tutorProfile?.school ?? null,
          }
        : null,
      request,
      order,
      tutor,
    });
  } catch (err) {
    console.error("GET conversation context:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
