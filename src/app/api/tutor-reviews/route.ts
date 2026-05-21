import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import { isVipParent } from "@/lib/platform/membership";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const profile = await fetchProfileOnce(supabase, user.id);
    if (!profile || profile.role !== "parent" || !isVipParent(profile)) {
      return NextResponse.json({ error: "仅 VIP 家长可评价学习伙伴" }, { status: 403 });
    }

    const body = await request.json();
    const { orderId, tutorUserId, tutorProfileId, rating, comment } = body as {
      orderId?: string;
      tutorUserId?: string;
      tutorProfileId?: string;
      rating?: number;
      comment?: string;
    };

    if (!orderId || !tutorUserId || !rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "参数不完整" }, { status: 400 });
    }

    const { data: order } = await supabase
      .from("orders")
      .select("id,parent_id,tutor_id,status")
      .eq("id", orderId)
      .eq("parent_id", user.id)
      .eq("status", "completed")
      .single();

    if (!order || order.tutor_id !== tutorUserId) {
      return NextResponse.json({ error: "订单不存在或未完成" }, { status: 400 });
    }

    const { error: insertErr } = await supabase.from("tutor_reviews").insert({
      order_id: orderId,
      parent_id: user.id,
      tutor_user_id: tutorUserId,
      tutor_profile_id: tutorProfileId ?? null,
      rating,
      comment: comment?.trim() || null,
    });

    if (insertErr) {
      if (insertErr.code === "23505") {
        return NextResponse.json({ error: "您已评价过该订单" }, { status: 400 });
      }
      return NextResponse.json({ error: insertErr.message }, { status: 400 });
    }

    const { data: agg } = await supabase
      .from("tutor_reviews")
      .select("rating")
      .eq("tutor_user_id", tutorUserId);

    if (agg?.length) {
      const avg =
        agg.reduce((s, r) => s + (r.rating as number), 0) / agg.length;
      await supabase
        .from("tutor_profiles")
        .update({ avg_rating: Math.round(avg * 100) / 100 })
        .eq("user_id", tutorUserId);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/tutor-reviews:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
