import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupportAdminId } from "@/lib/chat/support";
import { getOrCreateSupportSession, insertHubMessage } from "@/lib/chat/support-hub";
import { adminSearchPrimaryLabel, searchProfilesForAdmin } from "@/lib/admin/search-profiles";
import type { UserRole } from "@/types/database";

function normalizeJoinedProfile(
  profiles: unknown
): Record<string, unknown> | null {
  if (Array.isArray(profiles)) {
    const first = profiles[0];
    return first && typeof first === "object"
      ? (first as Record<string, unknown>)
      : null;
  }
  if (profiles && typeof profiles === "object") {
    return profiles as Record<string, unknown>;
  }
  return null;
}

/** 管理员主动与指定用户建立客服会话 */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const body = (await request.json()) as { userId?: string };
    const targetUserId = body.userId?.trim();
    if (!targetUserId) {
      return NextResponse.json({ error: "请指定用户" }, { status: 400 });
    }

    const db = createAdminClient();
    const { data: profile, error: profileErr } = await db
      .from("profiles")
      .select("id,role,display_name,email,phone")
      .eq("id", targetUserId)
      .maybeSingle();

    if (profileErr || !profile) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    if (profile.role === "admin") {
      return NextResponse.json({ error: "不能对管理员账号发起会话" }, { status: 400 });
    }

    let tutorName: string | null = null;
    if (profile.role === "tutor") {
      const { data: tp } = await db
        .from("tutor_profiles")
        .select("name")
        .eq("user_id", targetUserId)
        .maybeSingle();
      tutorName = tp?.name ?? null;
    }

    const result = await getOrCreateSupportSession(db, {
      userId: targetUserId,
      userRole: profile.role as UserRole,
      intent: "general",
      summary: `管理员主动联系 · ${adminSearchPrimaryLabel({
        ...profile,
        tutor_name: tutorName,
      })}`,
    });

    if (!result.session) {
      return NextResponse.json(
        { error: result.error ?? "创建会话失败" },
        { status: 500 }
      );
    }

    const adminId = (await getSupportAdminId(db)) ?? auth.user.id;
    await insertHubMessage(db, {
      chatId: result.session.chatId,
      conversationId: result.session.conversationId,
      senderId: adminId,
      content: "平台客服已与您建立联系，有任何问题请直接留言。",
      messageType: "system",
      metadata: { type: "admin_initiated" },
      fromUser: false,
    });

    const { data: conv } = await db
      .from("support_conversations")
      .select(
        "id,user_id,intent,status,cs_status,last_message,last_message_at,unread_count_admin,priority,related_tutor_id,related_request_id,chat_id,summary,payment_status,profiles:user_id(id,display_name,avatar_url,role,email,phone,wechat,qq,parent_membership,vip_expires_at)"
      )
      .eq("id", result.session.conversationId)
      .single();

    return NextResponse.json({
      success: true,
      conversationId: result.session.conversationId,
      chatId: result.session.chatId,
      conversation: conv,
    });
  } catch (err) {
    console.error("POST /api/admin/support/conversations:", err);
    return NextResponse.json({ error: "创建会话失败" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if ("error" in auth && auth.error) return auth.error;

    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() || "";
    const role = url.searchParams.get("role") || "all";
    const csStatus = url.searchParams.get("csStatus") || "all";

    const db = createAdminClient();
    let query = db
      .from("support_conversations")
      .select(
        "id,user_id,intent,status,cs_status,last_message,last_message_at,unread_count_admin,priority,related_tutor_id,related_request_id,chat_id,summary,payment_status,profiles:user_id(id,display_name,avatar_url,role,email,phone,wechat,qq,parent_membership,vip_expires_at)"
      )
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .limit(80);

    if (csStatus !== "all") {
      query = query.eq("cs_status", csStatus);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let list = data ?? [];

    if (role !== "all") {
      list = list.filter((row) => {
        const p = normalizeJoinedProfile(row.profiles);
        return p?.role === role;
      });
    }

    const requestIds = [
      ...new Set(
        list
          .map((r) => r.related_request_id as string | null)
          .filter((id): id is string => Boolean(id))
      ),
    ];
    const requestTitleById = new Map<string, string>();
    if (requestIds.length > 0) {
      const { data: reqs } = await db
        .from("parent_requests")
        .select("id,subject,grade")
        .in("id", requestIds);
      for (const r of reqs ?? []) {
        requestTitleById.set(r.id, `${r.subject} · ${r.grade}`);
      }
    }

    list = list.map((row) => ({
      ...row,
      request_title: row.related_request_id
        ? requestTitleById.get(row.related_request_id as string) ?? null
        : null,
    }));

    const tutorUserIds = [
      ...new Set(
        list
          .filter((row) => normalizeJoinedProfile(row.profiles)?.role === "tutor")
          .map((row) => row.user_id as string)
      ),
    ];
    const tutorNameByUserId = new Map<string, { name: string; school: string | null }>();
    if (tutorUserIds.length > 0) {
      const { data: tutors } = await db
        .from("tutor_profiles")
        .select("user_id,name,school")
        .in("user_id", tutorUserIds);
      for (const t of tutors ?? []) {
        tutorNameByUserId.set(t.user_id, { name: t.name, school: t.school });
      }
    }

    list = list.map((row) => {
      const p = normalizeJoinedProfile(row.profiles);
      if (!p || p.role !== "tutor") return row;
      const meta = tutorNameByUserId.get(row.user_id as string);
      if (!meta) return row;
      return {
        ...row,
        profiles: {
          ...p,
          tutor_name: meta.name,
          tutor_school: meta.school,
        },
      };
    }) as typeof list;

    if (q) {
      const { users: matched } = await searchProfilesForAdmin(db, q);
      const matchIds = new Set(matched.map((u) => u.id));
      const lower = q.toLowerCase();
      list = list.filter((row) => {
        if (matchIds.has(row.user_id as string)) return true;
        const p = normalizeJoinedProfile(row.profiles) as {
          display_name?: string;
          email?: string;
          phone?: string;
          tutor_name?: string;
          tutor_school?: string;
        } | null;
        const name = (
          p?.tutor_name ||
          p?.display_name ||
          p?.email ||
          ""
        ).toLowerCase();
        const phone = (p?.phone || "").toLowerCase();
        const school = (p?.tutor_school || "").toLowerCase();
        const title = ((row as { request_title?: string }).request_title || "").toLowerCase();
        const summary = (row.summary || "").toLowerCase();
        return (
          name.includes(lower) ||
          phone.includes(lower) ||
          school.includes(lower) ||
          title.includes(lower) ||
          summary.includes(lower) ||
          (row.user_id as string).includes(lower)
        );
      });
    }

    // 同一用户只显示一条会话（取最近活跃）
    const byUser = new Map<string, (typeof list)[0]>();
    for (const row of list) {
      const existing = byUser.get(row.user_id);
      if (!existing) {
        byUser.set(row.user_id, row);
        continue;
      }
      const ta = row.last_message_at ? new Date(row.last_message_at).getTime() : 0;
      const tb = existing.last_message_at
        ? new Date(existing.last_message_at).getTime()
        : 0;
      if (ta >= tb) {
        byUser.set(row.user_id, row);
      }
    }
    list = Array.from(byUser.values()).sort((a, b) => {
      const ta = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
      const tb = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
      return tb - ta;
    });

    return NextResponse.json({ conversations: list });
  } catch (err) {
    console.error("GET admin support conversations:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
