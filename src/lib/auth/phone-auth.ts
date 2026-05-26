import { normalizeEmail } from "@/lib/auth/messages";

/** 手机号伪装邮箱域名（Supabase Auth 仍使用 email+password） */
export const PHONE_AUTH_EMAIL_DOMAIN = "youxue.app";

export type AuthIdentifierMode = "phone" | "email";

export type ResolvedAuthIdentifier =
  | { mode: "phone"; authEmail: string; phone: string }
  | { mode: "email"; authEmail: string; phone: null };

/** 含 @ 视为邮箱，否则按手机号处理 */
export function detectAuthIdentifierMode(input: string): AuthIdentifierMode {
  return input.includes("@") ? "email" : "phone";
}

export function validateEmailForAuth(email: string): string | null {
  const normalized = normalizeEmail(email);
  if (!normalized) return "请输入邮箱";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return "邮箱格式错误";
  }
  return null;
}

/** 将用户输入解析为 Supabase 登录邮箱（手机号伪装或真实邮箱） */
export function resolveAuthIdentifier(
  input: string
): { ok: true; data: ResolvedAuthIdentifier } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: "请输入手机号或邮箱" };

  if (detectAuthIdentifierMode(trimmed) === "email") {
    const emailError = validateEmailForAuth(trimmed);
    if (emailError) return { ok: false, error: emailError };
    return {
      ok: true,
      data: { mode: "email", authEmail: normalizeEmail(trimmed), phone: null },
    };
  }

  const phoneError = validatePhoneForAuth(trimmed);
  if (phoneError) return { ok: false, error: phoneError };
  const phone = normalizePhone(trimmed);
  return {
    ok: true,
    data: { mode: "phone", authEmail: phoneToEmail(phone), phone },
  };
}
/** 去除空格、横线等非数字字符（保留纯数字） */
export function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "").replace(/-/g, "").replace(/\D/g, "");
}

/** 将中国大陆手机号转为 Supabase 登录邮箱 */
export function phoneToEmail(phone: string): string {
  const normalized = normalizePhone(phone);
  return `${normalized}@${PHONE_AUTH_EMAIL_DOMAIN}`;
}

/** 中国大陆 11 位手机号（1 开头） */
export function isValidChinaMobilePhone(phone: string): boolean {
  const normalized = normalizePhone(phone);
  return /^1[3-9]\d{9}$/.test(normalized);
}

export function validatePhoneForAuth(phone: string): string | null {
  const normalized = normalizePhone(phone);
  if (!normalized) return "请输入手机号";
  if (!isValidChinaMobilePhone(normalized)) return "手机号格式错误";
  return null;
}

export function validatePasswordForAuth(password: string): string | null {
  if (!password) return "请输入密码";
  if (password.length < 6) return "密码至少 6 位";
  return null;
}

export function isPhoneAuthEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith(`@${PHONE_AUTH_EMAIL_DOMAIN}`);
}

/** 从伪装邮箱还原手机号（仅 youxue.app 域名） */
export function emailToPhone(email: string | null | undefined): string | null {
  if (!email) return null;
  const lower = email.trim().toLowerCase();
  const suffix = `@${PHONE_AUTH_EMAIL_DOMAIN}`;
  if (!lower.endsWith(suffix)) return null;
  const local = lower.slice(0, -suffix.length);
  return isValidChinaMobilePhone(local) ? local : null;
}
