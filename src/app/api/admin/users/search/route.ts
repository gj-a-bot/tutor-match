import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  fetchRecentProfilesForAdmin,
  searchProfilesForAdmin,
} from "@/lib/admin/search-profiles";

export const runtime = "nodejs";

/** 管理员搜索用户（发起私信） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const db = createAdminClient();
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() ?? "";
    const recent = url.searchParams.get("recent") === "1";

    if (recent || !q) {
      const { users, error } = await fetchRecentProfilesForAdmin(db);
      if (error) {
        return NextResponse.json({ error }, { status: 500 });
      }
      return NextResponse.json({ users });
    }

    const { users, error } = await searchProfilesForAdmin(db, q);
    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ users });
  } catch (err) {
    console.error("GET /api/admin/users/search:", err);
    return NextResponse.json({ error: "搜索失败" }, { status: 500 });
  }
}
