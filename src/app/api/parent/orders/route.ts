import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import { listParentOrdersWithReviews } from "@/lib/platform/tutor-reviews";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const profile = await fetchProfileOnce(supabase, user.id);
    if (!profile || profile.role !== "parent") {
      return NextResponse.json({ error: "仅家长可查看" }, { status: 403 });
    }

    const orders = await listParentOrdersWithReviews(supabase, user.id);
    const pendingReviewCount = orders.filter((o) => o.canReview).length;

    return NextResponse.json({ orders, pendingReviewCount });
  } catch (err) {
    console.error("GET /api/parent/orders:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
