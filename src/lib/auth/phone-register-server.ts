import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/types/database";
import { ensureProfile } from "@/lib/auth/ensure-profile";
import { tryCreateAdminClient } from "@/lib/supabase/admin";
import {
  normalizePhone,
  phoneToEmail,
  isPhoneAuthEmail,
  validatePasswordForAuth,
} from "@/lib/auth/phone-auth";

async function findAuthUserIdByEmail(
  admin: SupabaseClient,
  authEmail: string
): Promise<string | null> {
  const target = authEmail.toLowerCase();
  for (let page = 1; page <= 5; page++) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error || !data?.users?.length) break;
    const hit = data.users.find((u) => u.email?.toLowerCase() === target);
    if (hit?.id) return hit.id;
    if (data.users.length < 200) break;
  }
  return null;
}

/** 将手机号账号在 Auth 侧标记为已验证（无需收邮件） */
export async function confirmPhoneAuthUser(
  admin: SupabaseClient,
  normalizedPhone: string,
  authEmail: string
): Promise<{ ok: boolean; userId?: string; error?: string }> {
  const { data: byPhone } = await admin
    .from("profiles")
    .select("id")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  let userId = byPhone?.id as string | undefined;

  if (!userId) {
    const { data: byEmail } = await admin
      .from("profiles")
      .select("id")
      .eq("email", authEmail)
      .maybeSingle();
    userId = byEmail?.id as string | undefined;
  }

  if (!userId) {
    userId = (await findAuthUserIdByEmail(admin, authEmail)) ?? undefined;
  }

  if (!userId) {
    return { ok: false, error: "未找到该手机号对应账号" };
  }

  const { error } = await admin.auth.admin.updateUserById(userId, {
    email_confirm: true,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, userId };
}

/** 服务端验证手机号账号密码（激活前必须证明账号归属） */
async function verifyPhoneAccountPassword(
  authEmail: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return { ok: false, error: "服务配置不完整" };
  }

  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await client.auth.signInWithPassword({
    email: authEmail,
    password,
  });

  if (error) {
    const code = (error.code || "").toLowerCase();
    const unconfirmed =
      code === "email_not_confirmed" ||
      error.message.toLowerCase().includes("email not confirmed");
    if (unconfirmed) {
      return { ok: true };
    }
    return { ok: false, error: "手机号或密码错误" };
  }

  return { ok: true };
}

export async function registerPhoneAccount(input: {
  phone: string;
  password: string;
  role: UserRole;
  displayName?: string;
}): Promise<{ ok: boolean; error?: string; existing?: boolean }> {
  const admin = tryCreateAdminClient();
  if (!admin) {
    return {
      ok: false,
      error:
        "服务端未配置 SUPABASE_SERVICE_ROLE_KEY，无法完成手机号注册。请在环境变量中配置后重试。",
    };
  }

  const normalizedPhone = normalizePhone(input.phone);
  const authEmail = phoneToEmail(normalizedPhone);
  const displayName =
    input.displayName?.trim() ||
    (input.role === "tutor"
      ? `同学${normalizedPhone.slice(-4)}`
      : `家长${normalizedPhone.slice(-4)}`);

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: authEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      role: input.role,
      display_name: displayName,
      phone: normalizedPhone,
    },
  });

  if (createError) {
    const msg = createError.message.toLowerCase();
    if (
      msg.includes("already") ||
      msg.includes("registered") ||
      msg.includes("exists")
    ) {
      const confirmed = await confirmPhoneAuthUser(admin, normalizedPhone, authEmail);
      if (!confirmed.ok) {
        return { ok: false, error: "该手机号已注册，请直接登录" };
      }
      await ensureProfile(admin, confirmed.userId!, {
        email: authEmail,
        phone: normalizedPhone,
        role: input.role,
        displayName,
      });
      return { ok: true, existing: true };
    }
    return { ok: false, error: createError.message };
  }

  const userId = created.user.id;
  const { error: profileError } = await ensureProfile(admin, userId, {
    email: authEmail,
    phone: normalizedPhone,
    role: input.role,
    displayName,
  });

  if (profileError) {
    console.warn("registerPhoneAccount ensureProfile:", profileError.message);
  }

  return { ok: true };
}

/** 登录时补救：此前注册但未 email_confirm 的手机号账号（须验证密码） */
export async function activatePhoneAccountForLogin(
  phone: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = tryCreateAdminClient();
  if (!admin) {
    return { ok: false, error: "服务配置不完整" };
  }

  const passwordError = validatePasswordForAuth(password);
  if (passwordError) {
    return { ok: false, error: passwordError };
  }

  const normalizedPhone = normalizePhone(phone);
  const authEmail = phoneToEmail(normalizedPhone);
  if (!isPhoneAuthEmail(authEmail)) {
    return { ok: false, error: "非手机号账号" };
  }

  const verified = await verifyPhoneAccountPassword(authEmail, password);
  if (!verified.ok) {
    return verified;
  }

  return confirmPhoneAuthUser(admin, normalizedPhone, authEmail);
}
