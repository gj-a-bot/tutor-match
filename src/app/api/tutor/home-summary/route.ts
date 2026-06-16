import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.role !== "tutor") {
      return NextResponse.json({ error: "仅大学生可访问" }, { status: 403 });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const isoDay = startOfDay.toISOString();

    const [tutorRes, ordersRes, todayAppsRes] = await Promise.all([
      supabase
        .from("tutor_profiles")
        .select("completed_order_count,avg_rating,hourly_rate,order_count")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("orders")
        .select("tutor_income,status")
        .eq("tutor_id", user.id)
        .eq("status", "completed"),
      supabase
        .from("applications")
        .select("tutor_id", { count: "exact", head: false })
        .eq("status", "accepted")
        .gte("updated_at", isoDay),
    ]);

    const tutor = tutorRes.data;
    const completedOrders =
      tutor?.completed_order_count ?? tutor?.order_count ?? 0;
    const avgRating = tutor?.avg_rating != null ? Number(tutor.avg_rating) : null;

    let totalIncome = 0;
    for (const o of ordersRes.data ?? []) {
      totalIncome += Number(o.tutor_income ?? 0);
    }
    if (totalIncome <= 0 && completedOrders > 0 && tutor?.hourly_rate) {
      totalIncome = completedOrders * Number(tutor.hourly_rate) * 2;
    }

    const todayTutorIds = new Set(
      (todayAppsRes.data ?? []).map((r) => r.tutor_id as string)
    );
    const todayAcceptedCount = todayTutorIds.size;

    return NextResponse.json({
      totalIncome: Math.round(totalIncome),
      avgRating,
      completedOrders,
      todayAcceptedCount,
    });
  } catch (err) {
    console.error("GET /api/tutor/home-summary:", err);
    return NextResponse.json(
      {
        totalIncome: 0,
        avgRating: null,
        completedOrders: 0,
        todayAcceptedCount: 0,
      },
      { status: 500 }
    );
  }
}
