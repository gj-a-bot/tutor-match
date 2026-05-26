"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  getAuthCallbackUrl,
  getAuthErrorMessage,
  normalizeEmail,
} from "@/lib/auth/messages";
import {
  phoneToEmail,
  validatePhoneForAuth,
  validateEmailForAuth,
} from "@/lib/auth/phone-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Box } from "@/components/ui/box";
import { PhoneInput } from "@/components/auth/phone-input";
import {
  AuthMethodSwitch,
  type AuthMethod,
} from "@/components/auth/auth-method-switch";

export default function ResetPasswordPage() {
  const [method, setMethod] = useState<AuthMethod>("phone");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    let authEmail: string;
    if (method === "phone") {
      const phoneError = validatePhoneForAuth(phone);
      if (phoneError) {
        setError(phoneError);
        return;
      }
      authEmail = phoneToEmail(phone.replace(/\D/g, ""));
    } else {
      const normalized = normalizeEmail(email);
      const emailError = validateEmailForAuth(normalized);
      if (emailError) {
        setError(emailError);
        return;
      }
      authEmail = normalized;
    }

    setLoading(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(authEmail, {
      redirectTo: getAuthCallbackUrl("/auth/update-password"),
    });

    setLoading(false);
    if (resetError) {
      setError(getAuthErrorMessage(resetError));
      return;
    }

    if (method === "email") {
      setMessage("重置邮件已发送，请查收邮箱并按链接设置新密码。");
    } else {
      setMessage(
        "若该手机号已注册，系统已尝试发送重置指引。手机号账号通常无法收信，请联系平台客服协助重置。"
      );
    }
  };

  return (
    <Box className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-boss-light px-4 py-12">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-2xl">重置密码</CardTitle>
          <CardDescription>
            {method === "phone" ? "输入注册手机号" : "输入注册邮箱（旧账号）"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthMethodSwitch method={method} onChange={setMethod} className="mb-5" />

          <form onSubmit={handleReset} className="space-y-4">
            {method === "phone" ? (
              <Box className="space-y-2">
                <Label htmlFor="phone">手机号</Label>
                <PhoneInput id="phone" value={phone} onChange={setPhone} />
              </Box>
            ) : (
              <Box className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-12 rounded-xl border-gray-200/80 bg-[#f7f7f7]"
                />
              </Box>
            )}

            {message && <p className="text-sm text-[#00A35C]">{message}</p>}
            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              type="submit"
              variant="boss"
              className="h-12 w-full rounded-xl"
              disabled={loading}
            >
              {loading ? "提交中…" : method === "email" ? "发送重置邮件" : "提交重置申请"}
            </Button>
          </form>

          {method === "phone" && (
            <p className="mt-4 text-center text-xs text-gray-500">
              手机号账号无法收信时，请通过「消息 → 平台客服」联系人工重置。
            </p>
          )}

          <p className="mt-6 text-center text-sm text-gray-500">
            <Link href="/auth/login" className="text-[#00BE6E] hover:underline">
              返回登录
            </Link>
          </p>
        </CardContent>
      </Card>
    </Box>
  );
}
