import type { AuthError } from "@supabase/supabase-js";
import { getSiteOrigin } from "@/lib/auth/app-origin";

export { getSiteOrigin } from "@/lib/auth/app-origin";

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function getAuthCallbackUrl(next = "/") {
  return `${getSiteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`;
}

/** 将 Supabase 英文错误转为可操作的中文提示 */
export function getAuthErrorMessage(error: AuthError): string {
  const msg = error.message.toLowerCase();
  const code = (error.code || "").toLowerCase();

  if (
    code === "email_not_confirmed" ||
    msg.includes("email not confirmed") ||
    msg.includes("email_not_confirmed")
  ) {
    return "账号尚未完成验证。手机号用户请重试登录，系统将自动激活；若仍失败请联系客服。";
  }

  if (msg.includes("invalid login credentials") || code === "invalid_credentials") {
    return "账号不存在或密码错误";
  }

  if (msg.includes("user not found")) {
    return "账号不存在";
  }

  if (msg.includes("user already registered") || msg.includes("already been registered")) {
    return "该手机号或邮箱已注册，请直接登录";
  }

  if (msg.includes("email rate limit") || msg.includes("rate limit")) {
    return "操作过于频繁，请稍后再试。";
  }

  return error.message;
}

export function getAuthExceptionMessage(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("failed to fetch") || msg.includes("fetch failed")) {
      return "无法连接认证服务。请先强制刷新页面，确认开发服务已重启；若仍失败，请关闭浏览器代理、广告拦截插件后重试。";
    }
    return error.message;
  }

  return "认证请求失败，请稍后重试。";
}

/** signUp 返回 user 但 identities 为空，表示邮箱已被注册 */
export function isDuplicateSignUp(
  user: { identities?: readonly unknown[] } | null | undefined
) {
  return !!user && (!user.identities || user.identities.length === 0);
}

/** 已创建用户但无 session，通常需要邮箱确认 */
export function needsEmailConfirmation(
  session: unknown,
  user: { identities?: readonly unknown[] } | null | undefined
) {
  return !!user && !session && !isDuplicateSignUp(user);
}
