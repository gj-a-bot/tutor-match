import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/types/database";
import { tryCreateAdminClient } from "@/lib/supabase/admin";

/** 联系客服统一入口（登录后） */
export const SUPPORT_MESSAGES_PATH = "/messages?support=1";

export function getSupportLoginRedirect() {
  return `/auth/login?redirect=${encodeURIComponent(SUPPORT_MESSAGES_PATH)}`;
}

let cachedSupportAdminId: string | null | undefined;

/** 测试或管理员变更后可调用以刷新缓存 */
export function resetSupportAdminIdCache() {
  cachedSupportAdminId = undefined;
}

/** 平台唯一客服：第一个管理员账号（须 service role；030 RLS 后用户 JWT 不可读 admin 行） */
export async function getSupportAdminId(
  _supabase?: SupabaseClient
): Promise<string | null> {
  if (cachedSupportAdminId !== undefined) {
    return cachedSupportAdminId ?? null;
  }

  const envId = process.env.SUPPORT_ADMIN_USER_ID?.trim() || null;
  const adminClient = tryCreateAdminClient();
  const db = adminClient ?? _supabase;

  if (!db) {
    cachedSupportAdminId = envId;
    return envId;
  }

  const { data, error } = await db
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.warn("getSupportAdminId:", error.message);
  }

  cachedSupportAdminId = data?.id ?? envId;
  if (!cachedSupportAdminId && !adminClient) {
    console.warn(
      "getSupportAdminId: 未配置 SUPABASE_SERVICE_ROLE_KEY，且用户 RLS 无法读取管理员账号"
    );
  }
  return cachedSupportAdminId ?? null;
}

/** 客服会话固定：用户为 parent，管理员为 tutor（避免正反两条会话） */
export function getCanonicalSupportParticipants(userId: string, adminId: string) {
  return { parentId: userId, tutorId: adminId };
}

/** 查找用户与管理员之间已存在的客服会话（兼容历史反向数据） */
export async function findSupportChat(
  supabase: SupabaseClient,
  userId: string,
  adminId: string
): Promise<string | null> {
  const { parentId, tutorId } = getCanonicalSupportParticipants(userId, adminId);

  const { data: canonical } = await supabase
    .from("chats")
    .select("id,last_message_at")
    .eq("parent_id", parentId)
    .eq("tutor_id", tutorId)
    .maybeSingle();

  if (canonical?.id) return canonical.id;

  const { data: legacy } = await supabase
    .from("chats")
    .select("id,last_message_at")
    .eq("parent_id", tutorId)
    .eq("tutor_id", parentId)
    .maybeSingle();

  return legacy?.id ?? null;
}

function isSupportChat(
  chat: { parent_id: string; tutor_id: string },
  userId: string,
  adminId: string
) {
  const { parentId, tutorId } = getCanonicalSupportParticipants(userId, adminId);
  return (
    (chat.parent_id === parentId && chat.tutor_id === tutorId) ||
    (chat.parent_id === tutorId && chat.tutor_id === parentId)
  );
}

/** 列表只保留一条客服会话（优先 canonical，否则保留最近活跃） */
export function dedupeSupportChats<T extends { id: string; parent_id: string; tutor_id: string; last_message_at: string | null }>(
  chats: T[],
  userId: string,
  adminId: string | null
): T[] {
  if (!adminId) return chats;

  const supportChats = chats.filter((c) => isSupportChat(c, userId, adminId));
  if (supportChats.length <= 1) return chats;

  const { parentId, tutorId } = getCanonicalSupportParticipants(userId, adminId);
  const canonical = supportChats.find(
    (c) => c.parent_id === parentId && c.tutor_id === tutorId
  );
  const keep =
    canonical ??
    [...supportChats].sort((a, b) => {
      const ta = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
      const tb = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
      return tb - ta;
    })[0];

  return chats.filter((c) => !isSupportChat(c, userId, adminId) || c.id === keep.id);
}

/** 获取或创建与唯一客服管理员的会话；已存在则直接返回 */
export async function ensureSupportChat(
  supabase: SupabaseClient,
  userId: string,
  userRole: UserRole
): Promise<{ chatId: string | null; error?: string }> {
  if (userRole === "admin") {
    return { chatId: null, error: "请使用管理后台「客服工作台」处理用户咨询" };
  }

  const adminId = await getSupportAdminId(supabase);
  if (!adminId) {
    return { chatId: null, error: "暂无平台客服，请稍后再试" };
  }

  const existingId = await findSupportChat(supabase, userId, adminId);
  if (existingId) {
    await supabase
      .from("chats")
      .update({ chat_type: "support" })
      .eq("id", existingId)
      .neq("chat_type", "order");
    await ensureChatParticipants(supabase, existingId, userId, adminId);
    return { chatId: existingId };
  }

  const { parentId, tutorId } = getCanonicalSupportParticipants(userId, adminId);

  const { data: created, error } = await supabase
    .from("chats")
    .insert({
      parent_id: parentId,
      tutor_id: tutorId,
      chat_type: "support",
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      const retryId = await findSupportChat(supabase, userId, adminId);
      if (retryId) return { chatId: retryId };
    }
    return { chatId: null, error: error.message };
  }

  await ensureChatParticipants(supabase, created.id, userId, adminId);

  return { chatId: created.id };
}

/** 确保用户与客服双方均有已读游标（用于 Tab 未读红点） */
export async function ensureChatParticipants(
  supabase: SupabaseClient,
  chatId: string,
  userId: string,
  adminId: string
) {
  const now = new Date().toISOString();
  await supabase.from("chat_participants").upsert(
    [
      { chat_id: chatId, user_id: userId, last_read_at: now },
      { chat_id: chatId, user_id: adminId, last_read_at: now },
    ],
    { onConflict: "chat_id,user_id" }
  );
}

/** 管理员工作台：为指定用户创建或打开客服会话 */
export async function ensureSupportChatForUser(
  supabase: SupabaseClient,
  targetUserId: string,
  targetRole: UserRole
): Promise<{ chatId: string | null; error?: string }> {
  if (targetRole === "admin") {
    return { chatId: null, error: "不能对管理员账号发起客服会话" };
  }

  const adminId = await getSupportAdminId(supabase);
  if (!adminId) {
    return { chatId: null, error: "暂无客服管理员账号" };
  }

  const existingId = await findSupportChat(supabase, targetUserId, adminId);
  if (existingId) {
    await supabase
      .from("chats")
      .update({ chat_type: "support" })
      .eq("id", existingId);
    await ensureChatParticipants(supabase, existingId, targetUserId, adminId);
    return { chatId: existingId };
  }

  return ensureSupportChat(supabase, targetUserId, targetRole);
}
