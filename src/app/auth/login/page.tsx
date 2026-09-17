"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ensureProfile } from "@/lib/auth/ensure-profile";
import { signInWithPasswordSafe } from "@/lib/auth/safe-auth";
import { getUserFacingErrorMessage } from "@/lib/api/request";
import {
  getRoleAwareLoginDestination,
  syncSessionToServer,
} from "@/lib/auth/login-redirect";
import { isTutorResumeComplete } from "@/lib/tutor/resume";
import { isTutorStudentVerificationSubmitted } from "@/lib/tutor/student-id-number";
import {
  getAuthErrorMessage,
  getAuthExceptionMessage,
  normalizeEmail,
} from "@/lib/auth/messages";
import {
  emailToPhone,
  normalizePhone,
  phoneToEmail,
  validatePasswordForAuth,
  validatePhoneForAuth,
  validateEmailForAuth,
} from "@/lib/auth/phone-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Box } from "@/components/ui/box";
import { AuthLegalConsent } from "@/components/auth/auth-legal-consent";
import { PhoneInput } from "@/components/auth/phone-input";
import {
  AuthMethodSwitch,
  type AuthMethod,
} from "@/components/auth/auth-method-switch";

export default function LoginPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [method, setMethod] = useState<AuthMethod>("phone");
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const [registered, setRegistered] = useState(false);
  const [registeredOrg, setRegisteredOrg] = useState(false);
  const [needConfirm, setNeedConfirm] = useState(false);
  const [callbackError, setCallbackError] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRedirectTo(params.get("redirect"));
    setRegistered(params.get("registered") === "1");
    setRegisteredOrg(params.get("org") === "1");
    const confirm = params.get("confirm") === "1";
    const cbErr = params.get("error") === "callback";
    setNeedConfirm(confirm);
    setCallbackError(cbErr);
    setResetDone(params.get("reset") === "1");
    if (confirm || cbErr) setMethod("email");

    if (params.get("force") === "1") {
      void supabase.auth.signOut().catch(() => {});
    }
  }, [supabase]);

  const handleResendConfirmation = async () => {
    const normalized = normalizeEmail(email);
    const emailError = validateEmailForAuth(normalized);
    if (emailError) {
      setError(emailError);
      return;
    }
    setResending(true);
    setError("");
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: normalized,
      });
      setResending(false);
      if (resendError) {
        setError(getAuthErrorMessage(resendError));
        return;
      }
      setInfo("验证邮件已重新发送，请查收邮箱（含垃圾箱）并点击确认链接后再登录。");
    } catch (err) {
      setResending(false);
      setError(getAuthExceptionMessage(err));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) {
      setError("请先阅读并勾选同意《用户协议》和《用户隐私协议》");
      return;
    }

    let authEmail: string;
    let profilePhone: string | null = null;

    if (method === "phone") {
      const phoneError = validatePhoneForAuth(phone);
      if (phoneError) {
        setError(phoneError);
        return;
      }
      profilePhone = normalizePhone(phone);
      authEmail = phoneToEmail(profilePhone);
    } else {
      const normalized = normalizeEmail(email);
      const emailError = validateEmailForAuth(normalized);
      if (emailError) {
        setError(emailError);
        return;
      }
      authEmail = normalized;
      profilePhone = emailToPhone(authEmail);
    }

    const passwordError = validatePasswordForAuth(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setLoading(true);
    setError("");
    setInfo("");

    try {
      const { data: signInData, error: authError } = await signInWithPasswordSafe(
        supabase,
        authEmail,
        password
      );

      if (authError) {
        const code = (authError.code || "").toLowerCase();
        const isUnconfirmed =
          code === "email_not_confirmed" ||
          authError.message.toLowerCase().includes("email not confirmed");

        if (method === "phone" && isUnconfirmed && profilePhone) {
          const activateRes = await fetch("/api/auth/activate-phone", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone: profilePhone, password }),
          });
          if (activateRes.ok) {
            const retry = await signInWithPasswordSafe(supabase, authEmail, password);
            if (!retry.error && retry.data.session && retry.data.user) {
              const authUser = retry.data.user;
              const meta = authUser.user_metadata as {
                role?: string;
                display_name?: string;
              };
              const { data: existing } = await supabase
                .from("profiles")
                .select("role")
                .eq("id", authUser.id)
                .maybeSingle();

              let role: "parent" | "tutor" | "admin" = "parent";
              if (existing?.role === "admin") role = "admin";
              else if (existing?.role === "tutor" || meta.role === "tutor")
                role = "tutor";

              await syncSessionToServer(retry.data.session);
              await ensureProfile(supabase, authUser.id, {
                email: authUser.email ?? authEmail,
                phone: profilePhone,
                role,
                displayName: meta.display_name,
              });

              let tutorState = { hasCompleteResume: true, hasStudentVerification: true };
              let orgState = { isOrgAccount: false };
              if (role === "tutor") {
                const { data: tp } = await supabase
                  .from("tutor_profiles")
                  .select(
                    "name,school,subjects,hourly_rate,bio,experience,available_times,student_id_number,student_id_url"
                  )
                  .eq("user_id", authUser.id)
                  .maybeSingle();
                tutorState = {
                  hasCompleteResume: isTutorResumeComplete(tp),
                  hasStudentVerification: isTutorStudentVerificationSubmitted(tp),
                };
              } else if (role === "parent") {
                const { data: orgProfile } = await supabase
                  .from("profiles")
                  .select("org_verified,org_cert_status")
                  .eq("id", authUser.id)
                  .maybeSingle();
                orgState = {
                  isOrgAccount:
                    orgProfile?.org_verified === true ||
                    orgProfile?.org_cert_status === "pending" ||
                    orgProfile?.org_cert_status === "approved" ||
                    orgProfile?.org_cert_status === "rejected",
                };
              }

              router.refresh();
              router.replace(
                getRoleAwareLoginDestination(redirectTo, role, tutorState, orgState)
              );
              return;
            }
          }
        }

        setError(getAuthErrorMessage(authError));
        setLoading(false);
        return;
      }

      if (!signInData.session || !signInData.user) {
        setError(
          method === "email"
            ? "登录未完成。若刚注册，请先查收邮件并点击确认链接；或检查邮箱与密码。"
            : "登录未完成，请检查手机号与密码"
        );
        setLoading(false);
        return;
      }

      const authUser = signInData.user;
      const meta = authUser.user_metadata as { role?: string; display_name?: string };
      const { data: existing } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authUser.id)
        .maybeSingle();

      let role: "parent" | "tutor" | "admin" = "parent";
      if (existing?.role === "admin") role = "admin";
      else if (existing?.role === "tutor" || meta.role === "tutor") role = "tutor";

      try {
        await syncSessionToServer(signInData.session);
      } catch (syncErr) {
        const syncMsg =
          syncErr instanceof Error ? syncErr.message : "登录状态同步失败";
        setError(
          syncMsg.includes("非法") || syncMsg.includes("请求来源")
            ? `${syncMsg}。请确认使用与站点一致的地址访问（勿混用 IP、localhost 与正式域名）。`
            : `${syncMsg}（请刷新后重试，或关闭代理/广告拦截）`
        );
        setLoading(false);
        return;
      }

      await ensureProfile(supabase, authUser.id, {
        email: authUser.email ?? authEmail,
        phone: profilePhone,
        role,
        displayName: meta.display_name,
      });

      let tutorState = { hasCompleteResume: true, hasStudentVerification: true };
      let orgState = { isOrgAccount: false };
      if (role === "tutor") {
        const { data: tp } = await supabase
          .from("tutor_profiles")
          .select(
            "name,school,subjects,hourly_rate,bio,experience,available_times,student_id_number,student_id_url"
          )
          .eq("user_id", authUser.id)
          .maybeSingle();
        tutorState = {
          hasCompleteResume: isTutorResumeComplete(tp),
          hasStudentVerification: isTutorStudentVerificationSubmitted(tp),
        };
      } else if (role === "parent") {
        const { data: orgProfile } = await supabase
          .from("profiles")
          .select("org_verified,org_cert_status")
          .eq("id", authUser.id)
          .maybeSingle();
        orgState = {
          isOrgAccount:
            orgProfile?.org_verified === true ||
            orgProfile?.org_cert_status === "pending" ||
            orgProfile?.org_cert_status === "approved" ||
            orgProfile?.org_cert_status === "rejected",
        };
      }

      const destination = getRoleAwareLoginDestination(
        redirectTo,
        role,
        tutorState,
        orgState
      );
      router.refresh();
      router.replace(destination);
    } catch (err) {
      setError(getUserFacingErrorMessage(err) || getAuthExceptionMessage(err));
      setLoading(false);
    }
  };

  return (
    <Box className="flex min-h-screen items-center justify-center bg-boss-light px-4 py-12">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-2xl">
            登录<span className="text-[#00BE6E]">优学家教</span>
          </CardTitle>
          <CardDescription>
            {method === "phone"
              ? "使用手机号与密码登录"
              : "使用注册邮箱与密码登录（旧账号）"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthMethodSwitch method={method} onChange={setMethod} className="mb-5" />

          {registered && !needConfirm && (
            <Box className="mb-4 rounded-lg bg-[#E8FFF3] px-4 py-3 text-sm text-[#00A35C]">
              {registeredOrg
                ? "机构注册成功。登录后即可进入机构工作台；材料审核通过后可发布信息。"
                : "注册成功，请使用手机号登录"}
            </Box>
          )}
          {method === "email" && needConfirm && (
            <Box className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              我们已向您的邮箱发送确认链接，请先点击邮件中的链接完成验证，再登录。
            </Box>
          )}
          {method === "email" && callbackError && (
            <Box className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              邮箱验证链接无效或已过期，请重新发送验证邮件或重置密码。
            </Box>
          )}
          {resetDone && (
            <Box className="mb-4 rounded-lg bg-[#E8FFF3] px-4 py-3 text-sm text-[#00A35C]">
              密码已更新，请使用新密码登录
            </Box>
          )}
          {info && (
            <Box className="mb-4 rounded-lg bg-[#E8FFF3] px-4 py-3 text-sm text-[#00A35C]">
              {info}
            </Box>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            {method === "phone" ? (
              <Box className="space-y-2">
                <Label htmlFor="phone">手机号</Label>
                <PhoneInput
                  id="phone"
                  value={phone}
                  onChange={setPhone}
                  autoComplete="tel-national"
                />
              </Box>
            ) : (
              <Box className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-12 rounded-xl border-gray-200/80 bg-[#f7f7f7] text-base focus-visible:ring-[#00BE6E]/20"
                />
              </Box>
            )}

            <Box className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 位"
                autoComplete="current-password"
                className="h-12 rounded-xl border-gray-200/80 bg-[#f7f7f7] text-base focus-visible:ring-[#00BE6E]/20"
              />
            </Box>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <AuthLegalConsent
              checked={agreedToTerms}
              onCheckedChange={(v) => {
                setAgreedToTerms(v);
                if (v) setError("");
              }}
              className="pt-1"
            />

            <Button
              type="submit"
              variant="boss"
              className="h-12 w-full rounded-xl text-base"
              disabled={loading || !agreedToTerms}
            >
              {loading ? "登录中…" : method === "phone" ? "手机号登录" : "邮箱登录"}
            </Button>
          </form>

          <Box className="mt-4 flex flex-col gap-2 text-center text-sm">
            {method === "email" && (
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={resending}
                className="text-[#00BE6E] hover:underline disabled:opacity-50"
              >
                {resending ? "发送中…" : "重新发送验证邮件"}
              </button>
            )}
            <Link href="/auth/reset-password" className="text-gray-500 hover:text-[#00BE6E]">
              忘记密码？
            </Link>
          </Box>

          <p className="mt-6 text-center text-sm text-gray-500">
            还没有账号？{" "}
            <Link href="/auth/register" className="text-[#00BE6E] hover:underline">
              手机号注册
            </Link>
          </p>
        </CardContent>
      </Card>
    </Box>
  );
}
