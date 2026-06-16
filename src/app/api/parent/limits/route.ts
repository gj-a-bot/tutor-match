import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchProfileOnce } from "@/lib/profile/fetch-profile";
import { getParentLimitsSummary } from "@/lib/platform/parent-limits";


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

    const profile = await fetchProfileOnce(supabase, user.id);
    if (!profile || profile.role !== "parent") {
      return NextResponse.json({ error: "仅家长可查看" }, { status: 403 });
    }

    const limits = await getParentLimitsSummary(supabase, profile);
    return NextResponse.json({ limits });
  } catch (err) {
    console.error("GET /api/parent/limits:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
