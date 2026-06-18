import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  computeAnnouncementExpiresAt,
  parseAnnouncementTargetRoles,
} from "@/lib/platform/announcements";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

/** GET: 公告列表（含已读人数） */
export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;

  const db = createAdminClient();
  const { data: rows, error } = await db
    .from("platform_announcements")
    .select(
      "id, title, content, target_roles, created_by, published_at, expires_at, created_at"
    )
    .order("published_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const ids = (rows ?? []).map((r) => r.id);
  let readCounts: Record<string, number> = {};

  if (ids.length > 0) {
    const { data: reads } = await db
      .from("platform_announcement_reads")
      .select("announcement_id")
      .in("announcement_id", ids);

    readCounts = (reads ?? []).reduce<Record<string, number>>((acc, row) => {
      acc[row.announcement_id] = (acc[row.announcement_id] ?? 0) + 1;
      return acc;
    }, {});
  }

  return NextResponse.json({
    announcements: (rows ?? []).map((row) => ({
      ...row,
      read_count: readCounts[row.id] ?? 0,
    })),
  });
}

/** POST: 发布公告 */
export async function POST(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;

  const body = await request.json();
  const { title, content, targetRoles } = body as {
    title?: string;
    content?: string;
    targetRoles?: unknown;
  };

  const trimmedTitle = title?.trim();
  const trimmedContent = content?.trim();
  const roles = parseAnnouncementTargetRoles(targetRoles);

  if (!trimmedTitle) {
    return NextResponse.json({ error: "请填写公告标题" }, { status: 400 });
  }
  if (!trimmedContent) {
    return NextResponse.json({ error: "请填写公告内容" }, { status: 400 });
  }
  if (!roles) {
    return NextResponse.json(
      { error: "请至少选择一种接收对象（家长或大学生）" },
      { status: 400 }
    );
  }

  const publishedAt = new Date();
  const db = createAdminClient();
  const { data, error } = await db
    .from("platform_announcements")
    .insert({
      title: trimmedTitle,
      content: trimmedContent,
      target_roles: roles,
      created_by: auth.user.id,
      published_at: publishedAt.toISOString(),
      expires_at: computeAnnouncementExpiresAt(publishedAt),
    })
    .select(
      "id, title, content, target_roles, created_by, published_at, expires_at, created_at"
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ announcement: data });
}
