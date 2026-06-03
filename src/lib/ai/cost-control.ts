import type { SupabaseClient } from "@supabase/supabase-js";
import { DAILY_LIMIT_FREE, DAILY_LIMIT_VIP } from "@/lib/constants/ai";
import { isVipParent } from "@/lib/platform/membership";
import type { Profile } from "@/types/database";

/** 最小 profile 类型（用于额度检查） */
type ProfileQuotaPick = Pick<
  Profile,
  "id" | "role" | "parent_membership" | "vip_expires_at" | "is_banned" | "ban_until"
>;

/**
 * 检查用户今日 AI 对话额度
 * 返回剩余可用轮次，-1 表示无限制
 */
export async function checkDailyQuota(
  supabase: SupabaseClient,
  profile: ProfileQuotaPick
): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  // 家教不使用 AI 对话
  if (profile.role === "tutor") {
    return { allowed: false, remaining: 0, limit: 0 };
  }

  const isVip = isVipParent(profile as Profile);

  // 普通家长不可使用小优，避免消耗 AI token
  if (profile.role === "parent" && !isVip) {
    return { allowed: false, remaining: 0, limit: 0 };
  }
  const limit = isVip ? DAILY_LIMIT_VIP : DAILY_LIMIT_FREE;

  // 先获取用户的所有 session ID
  const { data: userSessions } = await supabase
    .from("ai_chat_sessions")
    .select("id")
    .eq("user_id", profile.id);

  const sessionIds = (userSessions ?? []).map((s) => s.id);

  if (sessionIds.length === 0) {
    return { allowed: true, remaining: limit, limit };
  }

  // 统计今日该用户的消息数（只计 user 角色的消息）
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { count, error } = await supabase
    .from("ai_chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("role", "user")
    .gte("created_at", todayStart.toISOString())
    .in("session_id", sessionIds);

  if (error) {
    console.warn("checkDailyQuota error:", error.message);
    // 查询失败时放行，避免阻塞用户
    return { allowed: true, remaining: limit, limit };
  }

  const used = count ?? 0;
  const remaining = Math.max(0, limit - used);

  return {
    allowed: remaining > 0,
    remaining,
    limit,
  };
}

/**
 * 记录 token 消耗（更新 session 统计）
 */
export async function trackTokenUsage(
  supabase: SupabaseClient,
  sessionId: string,
  tokensUsed: number
): Promise<void> {
  // 先获取当前值，再累加
  const { data: session } = await supabase
    .from("ai_chat_sessions")
    .select("total_tokens, message_count")
    .eq("id", sessionId)
    .single();

  if (!session) return;

  await supabase
    .from("ai_chat_sessions")
    .update({
      total_tokens: (session.total_tokens ?? 0) + tokensUsed,
      message_count: (session.message_count ?? 0) + 1,
      last_message_at: new Date().toISOString(),
    })
    .eq("id", sessionId);
}
