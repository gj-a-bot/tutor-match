import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CsQueueStatus } from "@/types/platform";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const { id } = await params;
    const body = await request.json();
    const { csStatus, priority } = body as {
      csStatus?: CsQueueStatus;
      priority?: number;
    };

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (csStatus) patch.cs_status = csStatus;
    if (priority !== undefined) patch.priority = priority;

    const db = createAdminClient();
    const { error } = await db
      .from("support_conversations")
      .update(patch)
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH admin support conversation:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
