import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;
  const { user } = auth;

  const body = await request.json();
  const { id, action, admin_note } = body as {
    id: string;
    action: "approved" | "rejected";
    admin_note?: string;
  };

  if (!id || !action) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: unlockReq, error: fetchError } = await admin
    .from("unlock_requests")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchError || !unlockReq) {
    return NextResponse.json({ error: "申请不存在" }, { status: 404 });
  }

  const { error } = await admin
    .from("unlock_requests")
    .update({
      status: action,
      admin_note: admin_note || null,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (action === "approved") {
    await admin
      .from("profiles")
      .update({ contact_unlocked: true })
      .in("id", [unlockReq.requester_id, unlockReq.target_id]);
  }

  await admin.from("admin_logs").insert({
    admin_id: user.id,
    action: "review_unlock",
    target_type: "unlock_requests",
    target_id: id,
    details: { action, admin_note },
  });

  return NextResponse.json({ success: true });
}
