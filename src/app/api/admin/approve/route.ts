import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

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

  const { error } = await admin.from(table).update({ status: action }).eq("id", id);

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
