import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { markApplicationsViewedByParent } from "@/lib/platform/applications";

/** 家长查看某需求的投递列表时，标记为已读 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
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
      .single();

    if (profile?.role !== "parent") {
      return NextResponse.json({ error: "仅家长可操作" }, { status: 403 });
    }

    const body = await request.json();
    const { requestId } = body as { requestId?: string };

    if (!requestId) {
      return NextResponse.json({ error: "缺少 requestId" }, { status: 400 });
    }

    const { data: req } = await supabase
      .from("parent_requests")
      .select("id")
      .eq("id", requestId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!req) {
      return NextResponse.json({ error: "需求不存在" }, { status: 404 });
    }

    await markApplicationsViewedByParent(supabase, requestId, user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/applications/mark-viewed:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
