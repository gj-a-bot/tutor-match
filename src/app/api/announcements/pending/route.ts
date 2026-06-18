import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAnnouncementTargetRole } from "@/lib/platform/announcements";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

/** GET: 当前用户未确认且未过期的公告 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ announcements: [] });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_banned")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.is_banned || !isAnnouncementTargetRole(profile.role)) {
    return NextResponse.json({ announcements: [] });
  }

  const now = new Date().toISOString();

  const { data: announcements, error: annError } = await supabase
    .from("platform_announcements")
    .select("id, title, content, published_at, expires_at")
    .contains("target_roles", [profile.role])
    .gt("expires_at", now)
    .order("published_at", { ascending: true });

  if (annError) {
    return NextResponse.json({ error: annError.message }, { status: 500 });
  }

  if (!announcements?.length) {
    return NextResponse.json({ announcements: [] });
  }

  const { data: reads, error: readError } = await supabase
    .from("platform_announcement_reads")
    .select("announcement_id")
    .eq("user_id", user.id);

  if (readError) {
    return NextResponse.json({ error: readError.message }, { status: 500 });
  }

  const readIds = new Set((reads ?? []).map((r) => r.announcement_id));
  const pending = announcements.filter((a) => !readIds.has(a.id));

  return NextResponse.json({ announcements: pending });
}
