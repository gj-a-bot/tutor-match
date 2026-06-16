import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import { startMembershipUpgradeFlow } from "@/lib/platform/membership-upgrade";

/** @deprecated 请使用 POST /api/membership/start-upgrade */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const db = tryCreateAdminClient() ?? supabase;
    const result = await startMembershipUpgradeFlow(db, user.id);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, redirect: result.redirect });
  } catch (err) {
    console.error("POST /api/membership/upgrade:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
