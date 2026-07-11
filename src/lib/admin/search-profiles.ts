import type { SupabaseClient } from "@supabase/supabase-js";
import { emailToPhone } from "@/lib/auth/phone-auth";

const PROFILE_COLUMNS =
  "id,display_name,email,role,avatar_url,phone,wechat,qq,org_name,created_at" as const;

export type AdminSearchProfile = {
  id: string;
  display_name: string | null;
  email: string | null;
  role: string;
  avatar_url: string | null;
  phone: string | null;
  wechat?: string | null;
  qq?: string | null;
  org_name?: string | null;
  /** 大学生简历姓名（可能与 display_name 不同） */
  tutor_name?: string | null;
  tutor_school?: string | null;
  created_at?: string | null;
};

/** 展示用标签（字段均可选，便于局部 profile 查询） */
export type AdminSearchProfileLabelInput = {
  id?: string;
  role?: string;
  display_name?: string | null;
  email?: string | null;
  phone?: string | null;
  org_name?: string | null;
  tutor_name?: string | null;
  tutor_school?: string | null;
  wechat?: string | null;
};

type TutorMeta = { user_id: string; name: string; school: string | null };

function sanitizeKeyword(q: string): string {
  return q.replace(/[%_]/g, "").trim();
}

function ilikePattern(keyword: string): string {
  return `%${keyword}%`;
}

function dedupeProfiles(rows: AdminSearchProfile[]): AdminSearchProfile[] {
  const map = new Map<string, AdminSearchProfile>();
  for (const row of rows) {
    map.set(row.id, row);
  }
  return Array.from(map.values())
    .sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    })
    .slice(0, 20)
    .map(({ created_at: _c, ...rest }) => rest);
}

async function enrichWithTutorMeta(
  db: SupabaseClient,
  users: AdminSearchProfile[]
): Promise<AdminSearchProfile[]> {
  const tutorIds = users.filter((u) => u.role === "tutor").map((u) => u.id);
  if (tutorIds.length === 0) return users;

  const { data } = await db
    .from("tutor_profiles")
    .select("user_id,name,school")
    .in("user_id", tutorIds);

  const meta = new Map<string, TutorMeta>(
    (data ?? []).map((row) => [row.user_id, row as TutorMeta])
  );

  return users.map((u) => {
    const t = meta.get(u.id);
    if (!t) return u;
    return {
      ...u,
      tutor_name: t.name,
      tutor_school: t.school,
    };
  });
}

async function fetchProfilesByIds(
  db: SupabaseClient,
  ids: string[]
): Promise<AdminSearchProfile[]> {
  if (ids.length === 0) return [];
  const { data, error } = await db
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .in("id", ids)
    .neq("role", "admin");
  if (error || !data) return [];
  return data as AdminSearchProfile[];
}

async function searchTutorUserIds(
  db: SupabaseClient,
  pattern: string
): Promise<{ userIds: string[]; tutorMeta: Map<string, TutorMeta> }> {
  const [byName, bySchool, byStudentId] = await Promise.all([
    db
      .from("tutor_profiles")
      .select("user_id,name,school")
      .ilike("name", pattern)
      .limit(20),
    db
      .from("tutor_profiles")
      .select("user_id,name,school")
      .ilike("school", pattern)
      .limit(20),
    db
      .from("tutor_profiles")
      .select("user_id,name,school")
      .ilike("student_id_number", pattern)
      .limit(20),
  ]);

  const tutorMeta = new Map<string, TutorMeta>();
  const userIds: string[] = [];

  for (const row of [...(byName.data ?? []), ...(bySchool.data ?? []), ...(byStudentId.data ?? [])]) {
    const t = row as TutorMeta;
    if (!t.user_id) continue;
    tutorMeta.set(t.user_id, t);
    userIds.push(t.user_id);
  }

  return { userIds: [...new Set(userIds)], tutorMeta };
}

/** 最近注册用户（打开联系用户弹窗时用） */
export async function fetchRecentProfilesForAdmin(
  db: SupabaseClient,
  limit = 20
): Promise<{ users: AdminSearchProfile[]; error?: string }> {
  const { data, error } = await db
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .neq("role", "admin")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return { users: [], error: error.message };
  const users = await enrichWithTutorMeta(db, (data ?? []) as AdminSearchProfile[]);
  return { users: users.map(({ created_at: _c, ...rest }) => rest) };
}

/** 按昵称 / 简历名 / 邮箱 / 手机 / 微信 / 机构名等模糊搜索 */
export async function searchProfilesForAdmin(
  db: SupabaseClient,
  q: string
): Promise<{ users: AdminSearchProfile[]; error?: string }> {
  const trimmed = q.trim();
  if (!trimmed) return { users: [] };

  const uuidRe =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (uuidRe.test(trimmed)) {
    const { data, error } = await db
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", trimmed)
      .neq("role", "admin")
      .maybeSingle();
    if (error) return { users: [], error: error.message };
    if (!data) return { users: [] };
    const [enriched] = await enrichWithTutorMeta(db, [data as AdminSearchProfile]);
    const { created_at: _c, ...rest } = enriched;
    return { users: [rest] };
  }

  const keyword = sanitizeKeyword(trimmed);
  if (!keyword) return { users: [] };

  const pattern = ilikePattern(keyword);
  const digitKeyword = keyword.replace(/\D/g, "");

  const profileQueries = [
    db
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .neq("role", "admin")
      .ilike("display_name", pattern)
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .neq("role", "admin")
      .ilike("email", pattern)
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .neq("role", "admin")
      .not("phone", "is", null)
      .ilike("phone", pattern)
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .neq("role", "admin")
      .not("wechat", "is", null)
      .ilike("wechat", pattern)
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .neq("role", "admin")
      .not("qq", "is", null)
      .ilike("qq", pattern)
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .neq("role", "admin")
      .not("org_name", "is", null)
      .ilike("org_name", pattern)
      .order("created_at", { ascending: false })
      .limit(20),
  ];

  if (digitKeyword.length >= 4) {
    profileQueries.push(
      db
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .neq("role", "admin")
        .not("phone", "is", null)
        .ilike("phone", `%${digitKeyword}%`)
        .order("created_at", { ascending: false })
        .limit(20)
    );
  }

  const [profileResults, tutorSearch] = await Promise.all([
    Promise.all(profileQueries),
    searchTutorUserIds(db, pattern),
  ]);

  const firstErr = profileResults.find((r) => r.error)?.error;
  const profileRows: AdminSearchProfile[] = [];
  for (const result of profileResults) {
    for (const row of result.data ?? []) {
      profileRows.push(row as AdminSearchProfile);
    }
  }

  let tutorProfileRows: AdminSearchProfile[] = [];
  if (tutorSearch.userIds.length > 0) {
    tutorProfileRows = await fetchProfilesByIds(db, tutorSearch.userIds);
    tutorProfileRows = tutorProfileRows.map((p) => {
      const t = tutorSearch.tutorMeta.get(p.id);
      if (!t) return p;
      return {
        ...p,
        tutor_name: t.name,
        tutor_school: t.school,
      };
    });
  }

  const merged = dedupeProfiles([...profileRows, ...tutorProfileRows]);
  if (firstErr && merged.length === 0) {
    return { users: [], error: firstErr.message };
  }

  const needsEnrich = merged.filter((u) => u.role === "tutor" && !u.tutor_name);
  if (needsEnrich.length === 0) {
    return { users: merged };
  }

  const enriched = await enrichWithTutorMeta(db, merged);
  return {
    users: enriched.map(({ created_at: _c, ...rest }) => rest),
  };
}

/** 管理员搜索结果展示用主标题 */
export function adminSearchPrimaryLabel(user: AdminSearchProfileLabelInput): string {
  return (
    user.tutor_name?.trim() ||
    user.display_name?.trim() ||
    user.org_name?.trim() ||
    user.phone ||
    emailToPhone(user.email) ||
    user.email ||
    "未命名用户"
  );
}

/** 管理员搜索结果展示用副标题（便于核对身份） */
export function adminSearchSecondaryLabel(user: AdminSearchProfileLabelInput): string {
  const parts: string[] = [];
  const roleLabel =
    user.role === "parent" ? "家长" : user.role === "tutor" ? "大学生" : user.role ?? "用户";
  parts.push(roleLabel);

  if (user.phone) parts.push(`手机 ${user.phone}`);

  const loginPhone = emailToPhone(user.email);
  if (loginPhone && loginPhone !== user.phone) {
    parts.push(`登录号 ${loginPhone}`);
  }

  if (
    user.tutor_name &&
    user.display_name &&
    user.tutor_name.trim() !== user.display_name.trim()
  ) {
    parts.push(`账号昵称 ${user.display_name}`);
  } else if (
    user.display_name &&
    user.tutor_name &&
    user.tutor_name.trim() === user.display_name.trim() &&
    user.display_name.startsWith("同学")
  ) {
    parts.push(`账号昵称 ${user.display_name}`);
  } else if (
    user.display_name &&
    !user.tutor_name &&
    user.display_name.trim()
  ) {
    parts.push(`昵称 ${user.display_name}`);
  }

  if (user.tutor_school) parts.push(user.tutor_school);
  if (user.org_name) parts.push(`机构 ${user.org_name}`);
  if (user.wechat) parts.push(`微信 ${user.wechat}`);

  return parts.join(" · ");
}
