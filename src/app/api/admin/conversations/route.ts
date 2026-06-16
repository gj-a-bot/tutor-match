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
      .from("support_conversations")
      .select(
        "id,user_id,intent,status,payment_status,match_amount,match_schedule,match_lesson_count,match_teaching_mode,matched_tutor_id,related_tutor_id,related_request_id,related_application_id,chat_id,order_id,summary,created_at,updated_at,profiles:user_id(display_name,email)"
      )
      .in("status", ["open", "assigned"])
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rows = data ?? [];
    const tutorUserIds = [
      ...new Set(
        rows
          .map((r) => r.matched_tutor_id ?? r.related_tutor_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];
    const requestIds = [
      ...new Set(
        rows.map((r) => r.related_request_id).filter((id): id is string => Boolean(id))
      ),
    ];

    const [tutorsRes, requestsRes] = await Promise.all([
      tutorUserIds.length
        ? db
            .from("tutor_profiles")
            .select(
              "id,user_id,name,school,major,subjects,hourly_rate,current_status,active_order_count,max_concurrent_orders"
            )
            .in("user_id", tutorUserIds)
        : Promise.resolve({ data: [] }),
      requestIds.length
        ? db
            .from("parent_requests")
            .select(
              "id,subject,grade,region,budget_min,budget_max,lesson_frequency,lesson_hours,expected_duration,estimated_total_price,platform_service_fee,tutor_expected_income,schedule,teaching_mode,lifecycle_status,assigned_tutor_user_id,admin_withdrawn_at"
            )
            .in("id", requestIds)
        : Promise.resolve({ data: [] }),
    ]);

    const tutorByUser = new Map(
      (tutorsRes.data ?? []).map((t) => [t.user_id, t])
    );
    const requestById = new Map((requestsRes.data ?? []).map((r) => [r.id, r]));

    const conversations = rows.map((row) => {
      const tutorUserId = row.matched_tutor_id ?? row.related_tutor_id;
      return {
        ...row,
        tutor_profile: tutorUserId ? tutorByUser.get(tutorUserId) ?? null : null,
        related_request: row.related_request_id
          ? requestById.get(row.related_request_id) ?? null
          : null,
      };
    });

    return NextResponse.json({ conversations });
  } catch (err) {
    console.error("GET /api/admin/conversations:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
