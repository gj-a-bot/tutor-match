"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  getAuthCallbackUrl,
  getAuthErrorMessage,
  normalizeEmail,
} from "@/lib/auth/messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Box } from "@/components/ui/box";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      normalizeEmail(email),
      { redirectTo: getAuthCallbackUrl("/auth/update-password") }
    );

    setLoading(false);
    if (resetError) {
      setError(getAuthErrorMessage(resetError));
      return;
    }
    setMessage("重置邮件已发送，请查收邮箱并按链接设置新密码。");
  };

  return (
    <Box className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-boss-light px-4 py-12">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">重置密码</CardTitle>
          <CardDescription>输入注册邮箱，我们将发送重置链接</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleReset} className="space-y-4">
            <Box className="space-y-2">
              <Label htmlFor="email">邮箱</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Box>
            {message && (
              <p className="text-sm text-[#00A35C]">{message}</p>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" variant="boss" className="w-full" disabled={loading}>
              {loading ? "发送中…" : "发送重置邮件"}
            </Button>
          </form>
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
