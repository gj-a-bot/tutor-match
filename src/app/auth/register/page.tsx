"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";
import { ensureProfile } from "@/lib/auth/ensure-profile";
import {
  getAuthCallbackUrl,
  getAuthErrorMessage,
  getAuthExceptionMessage,
  isDuplicateSignUp,
  needsEmailConfirmation,
  normalizeEmail,
} from "@/lib/auth/messages";
import { Box } from "@/components/ui/box";
import { AuthLegalConsent } from "@/components/auth/auth-legal-consent";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("parent");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const supabase = createClient();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) {
      setError("请先阅读并勾选同意《用户协议》和《用户隐私协议》");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const normalizedEmail = normalizeEmail(email);
      const { data: signUpData, error: authError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            role,
            display_name: displayName || normalizedEmail.split("@")[0],
          },
          emailRedirectTo: getAuthCallbackUrl("/"),
        },
      });

      if (authError) {
        const msg = authError.message;
        if (msg.toLowerCase().includes("database error")) {
          setError(
            "注册时数据库写入失败。请在 Supabase SQL Editor 执行 supabase/schema.sql 中的注册触发器与 profiles 策略后重试。"
          );
        } else {
          setError(getAuthErrorMessage(authError));
        }
        setLoading(false);
        return;
      }

      if (isDuplicateSignUp(signUpData.user)) {
        setError("该邮箱已注册，请直接登录；若忘记密码可使用重置密码。");
        setLoading(false);
        return;
      }

      if (signUpData.user) {
        const { error: profileError } = await ensureProfile(supabase, signUpData.user.id, {
          email: signUpData.user.email ?? normalizedEmail,
          role,
          displayName: displayName || normalizedEmail.split("@")[0],
        });
        if (profileError) {
          console.warn("ensureProfile:", profileError.message);
        }
      }

      await supabase.auth.signOut();

      if (needsEmailConfirmation(signUpData.session, signUpData.user)) {
        router.push("/auth/login?confirm=1");
      } else {
        router.push("/auth/login?registered=1");
      }
      router.refresh();
    } catch (err) {
      setError(getAuthExceptionMessage(err));
    }
    setLoading(false);
  };

  return (
    <Box className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-boss-light px-4 py-12">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            注册<span className="text-[#00BE6E]">优学家教</span>
          </CardTitle>
          <CardDescription>选择身份，开始使用平台</CardDescription>
        </CardHeader>
        <CardContent>
          <Box className="mb-6 grid grid-cols-2 gap-3">
            {(
              [
                { value: "parent" as const, label: "我是家长", desc: "发布需求、接收投递简历" },
                { value: "tutor" as const, label: "我是大学生", desc: "填写简历、向需求投递" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setRole(item.value)}
                className={cn(
                  "rounded-xl border-2 p-4 text-left transition-all",
                  role === item.value
                    ? "border-[#00BE6E] bg-[#E8FFF3]"
                    : "border-gray-100 hover:border-gray-200"
                )}
              >
                <p className="font-semibold text-boss-dark">{item.label}</p>
                <p className="mt-1 text-xs text-gray-500">{item.desc}</p>
              </button>
            ))}
          </Box>
          <form onSubmit={handleRegister} className="space-y-4">
            <Box className="space-y-2">
              <Label htmlFor="displayName">昵称</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="您的称呼"
              />
            </Box>
            <Box className="space-y-2">
              <Label htmlFor="email">邮箱</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </Box>
            <Box className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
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
              {loading ? "注册中…" : "注册"}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-gray-500">
            已有账号？{" "}
            <Link href="/auth/login" className="text-[#00BE6E] hover:underline">
              去登录
            </Link>
          </p>
        </CardContent>
      </Card>
    </Box>
  );
}
