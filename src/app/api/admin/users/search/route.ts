import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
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
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "未登录" }, { status: 401 });
    }

    const db = createAdminClient();
    const { data: adminProfile, error: roleError } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (roleError) {
      return NextResponse.json({ error: roleError.message }, { status: 500 });
    }
    if (adminProfile?.role !== "admin") {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }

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
