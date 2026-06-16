import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { reviewApplication } from "@/lib/platform/applications";
import { completeParentAcceptApplication } from "@/lib/platform/accept-application";

/** 家长接收 / 拒绝学生投递 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { action } = body as { action?: "accepted" | "rejected" };

    if (action !== "accepted" && action !== "rejected") {
      return NextResponse.json({ error: "无效操作" }, { status: 400 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "parent") {
      return NextResponse.json({ error: "仅家长可处理投递" }, { status: 403 });
    }

    if (action === "accepted") {
      const adminDb = createAdminClient();
      const result = await completeParentAcceptApplication(adminDb, id, user.id);
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        status: "accepted",
        redirect: result.redirect ?? "/messages",
      });
    }

    const result = await reviewApplication(supabase, id, user.id, action);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, status: result.status });
  } catch (err) {
    console.error("PATCH /api/applications/[id]:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
