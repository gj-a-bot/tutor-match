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
import {
  getAuthErrorMessage,
  getAuthExceptionMessage,
  normalizeEmail,
} from "@/lib/auth/messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Box } from "@/components/ui/box";
import { AuthLegalConsent } from "@/components/auth/auth-legal-consent";

export default function LoginPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const [registered, setRegistered] = useState(false);
  const [needConfirm, setNeedConfirm] = useState(false);
  const [callbackError, setCallbackError] = useState(false);
  const [resetDone, setResetDone] = useState(false);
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
    setNeedConfirm(params.get("confirm") === "1");
    setCallbackError(params.get("error") === "callback");
    setResetDone(params.get("reset") === "1");

    // 切换账号：后台尝试退出，不阻塞页面展示
    if (params.get("force") === "1") {
      void supabase.auth.signOut().catch(() => {});
    }
  }, [supabase]);

  const handleResendConfirmation = async () => {
    const normalized = normalizeEmail(email);
    if (!normalized) {
      setError("请先填写注册邮箱");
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
    setLoading(true);
    setError("");
    setInfo("");

    try {
      const normalizedEmail = normalizeEmail(email);
      const { data: signInData, error: authError } = await signInWithPasswordSafe(
        supabase,
        normalizedEmail,
        password
      );

      if (authError) {
        setError(getAuthErrorMessage(authError));
        setLoading(false);
        return;
      }

      if (!signInData.session || !signInData.user) {
        setError(
          "登录未完成。若刚注册，请先查收邮件并点击确认链接；或检查邮箱与密码是否正确。"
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
        setError(
          syncErr instanceof Error
            ? `${syncErr.message}（请刷新后重试，或关闭代理/广告拦截）`
            : "登录状态同步失败，请刷新页面后重试"
        );
        setLoading(false);
        return;
      }

      await ensureProfile(supabase, authUser.id, {
        email: authUser.email ?? normalizedEmail,
        role,
        displayName: meta.display_name,
      });

      let hasCompleteResume = true;
      if (role === "tutor") {
        const { data: tp } = await supabase
          .from("tutor_profiles")
          .select(
            "name,school,subjects,hourly_rate,bio,experience,available_times"
          )
          .eq("user_id", authUser.id)
          .maybeSingle();
        hasCompleteResume = isTutorResumeComplete(tp);
      }

      const destination = getRoleAwareLoginDestination(
        redirectTo,
        role,
        hasCompleteResume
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
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            登录<span className="text-[#00BE6E]">优学家教</span>
          </CardTitle>
          <CardDescription>使用邮箱登录您的账号</CardDescription>
        </CardHeader>
        <CardContent>
          {registered && !needConfirm && (
            <Box className="mb-4 rounded-lg bg-[#E8FFF3] px-4 py-3 text-sm text-[#00A35C]">
              注册成功，请登录后使用平台
            </Box>
          )}
          {needConfirm && (
            <Box className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              我们已向您的邮箱发送确认链接，请先点击邮件中的链接完成验证，再使用下方登录。
            </Box>
          )}
          {callbackError && (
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
            <Box className="space-y-2">
              <Label htmlFor="email">邮箱</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Box>
            <Box className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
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
              className="w-full"
              disabled={loading || !agreedToTerms}
            >
              {loading ? "登录中…" : "登录"}
            </Button>
          </form>
          <Box className="mt-4 flex flex-col gap-2 text-center text-sm">
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resending}
              className="text-[#00BE6E] hover:underline disabled:opacity-50"
            >
              {resending ? "发送中…" : "重新发送验证邮件"}
            </button>
            <Link href="/auth/reset-password" className="text-gray-500 hover:text-[#00BE6E]">
              忘记密码？重置密码
            </Link>
          </Box>
          <p className="mt-6 text-center text-sm text-gray-500">
            还没有账号？{" "}
            <Link href="/auth/register" className="text-[#00BE6E] hover:underline">
              立即注册
            </Link>
          </p>
        </CardContent>
      </Card>
    </Box>
  );
}
