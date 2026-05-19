import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce, invalidateProfileCache } from "@/lib/profile/fetch-profile";

/** 演示：开通 VIP（生产环境应对接支付） */
export async function POST() {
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
      return NextResponse.json({ error: "仅学习需求方可开通会员" }, { status: 403 });
    }

    const expires = new Date();
    expires.setMonth(expires.getMonth() + 12);

    const { error } = await supabase
      .from("profiles")
      .update({
        parent_membership: "vip",
        vip_expires_at: expires.toISOString(),
      })
      .eq("id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    invalidateProfileCache(user.id);

    return NextResponse.json({
      ok: true,
      membership: "vip",
      expiresAt: expires.toISOString(),
    });
  } catch (err) {
    console.error("POST /api/membership/upgrade:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
