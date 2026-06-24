import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canUsePrepAssistant } from "@/lib/ai/access";
import { getTutorPrepAccess } from "@/lib/ai/tutor-prep-access";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

/** 查询大学生当前是否可用小优备课（须已接单且未结算） */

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

    if (!canUsePrepAssistant(profile)) {
      return NextResponse.json(
        { error: "小优备课仅面向大学生家教", code: "PREP_TUTOR_ONLY" },
        { status: 403 }
      );
    }

    if (profile?.role === "admin") {
      return NextResponse.json({
        allowed: true,
        context: {},
      });
    }

    const access = await getTutorPrepAccess(supabase, user.id);
    return NextResponse.json(access);
  } catch (err) {
    console.error("GET /api/ai/tutor/prep/access:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
