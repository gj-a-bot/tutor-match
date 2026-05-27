import type { SupabaseClient } from "@supabase/supabase-js";

const PROFILE_COLUMNS =
  "id,display_name,email,role,avatar_url,phone,created_at" as const;

export type AdminSearchProfile = {
  id: string;
  display_name: string | null;
  email: string | null;
  role: string;
  avatar_url: string | null;
  phone: string | null;
  created_at?: string | null;
};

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
  return { users: (data ?? []) as AdminSearchProfile[] };
}

/** 按昵称 / 邮箱 / 手机模糊搜索（分字段查询，避免 .or 语法问题） */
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
    return { users: data ? [data as AdminSearchProfile] : [] };
  }

  const keyword = trimmed.replace(/[%_]/g, "").trim();
  if (!keyword) return { users: [] };

  const pattern = `%${keyword}%`;

  const [byName, byEmail, byPhone] = await Promise.all([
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
  ]);

  const firstErr = byName.error ?? byEmail.error ?? byPhone.error;
  if (firstErr && !byName.data?.length && !byEmail.data?.length && !byPhone.data?.length) {
    return { users: [], error: firstErr.message };
  }

  const map = new Map<string, AdminSearchProfile>();
  for (const row of [...(byName.data ?? []), ...(byEmail.data ?? []), ...(byPhone.data ?? [])]) {
    map.set(row.id, row as AdminSearchProfile);
  }

  const users = Array.from(map.values())
    .sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    })
    .slice(0, 20)
    .map(({ created_at: _c, ...rest }) => rest);

  return { users };
}
