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
  const { type, id, action } = body as {
    type: "tutor" | "request";
    id: string;
    action: "approved" | "rejected";
  };

  if (!type || !id || !action) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  const admin = createAdminClient();
  const table = type === "tutor" ? "tutor_profiles" : "parent_requests";

  const patch: Record<string, unknown> = { status: action };
  if (type === "request" && action === "approved") {
    patch.lifecycle_status = "open";
  }
  if (type === "request" && action === "rejected") {
    patch.lifecycle_status = "cancelled";
  }

  const { error } = await admin.from(table).update(patch).eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.from("admin_logs").insert({
    admin_id: user.id,
    action: `approve_${type}`,
    target_type: table,
    target_id: id,
    details: { action },
  });

  return NextResponse.json({ success: true });
}
