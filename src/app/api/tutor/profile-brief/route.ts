import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 当前登录大学生的简历 ID（用于投递） */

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
      .from("tutor_profiles")
      .select("id,user_id,name,status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json(
        { error: "请先完善简历", redirect: "/tutor/edit" },
        { status: 403 }
      );
    }

    return NextResponse.json({ tutorProfileId: profile.id, name: profile.name });
  } catch (err) {
    console.error("GET /api/tutor/profile-brief:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
