import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAnnouncementTargetRole } from "@/lib/platform/announcements";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

/** POST: 确认收到公告 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_banned")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.is_banned || !isAnnouncementTargetRole(profile.role)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const { data: announcement } = await supabase
    .from("platform_announcements")
    .select("id, target_roles, expires_at")
    .eq("id", id)
    .maybeSingle();

  if (!announcement) {
    return NextResponse.json({ error: "公告不存在或已过期" }, { status: 404 });
  }

  if (new Date(announcement.expires_at) <= new Date()) {
    return NextResponse.json({ error: "公告已过期" }, { status: 410 });
  }

  if (!announcement.target_roles.includes(profile.role)) {
    return NextResponse.json({ error: "该公告不面向您的账号类型" }, { status: 403 });
  }

  const { error } = await supabase.from("platform_announcement_reads").insert({
    announcement_id: id,
    user_id: user.id,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
