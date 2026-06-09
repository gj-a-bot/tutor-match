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
import { syncSessionToServer } from "@/lib/auth/login-redirect";
import {
  getAuthCallbackUrl,
  getAuthErrorMessage,
  getAuthExceptionMessage,
  isDuplicateSignUp,
  needsEmailConfirmation,
  normalizeEmail,
} from "@/lib/auth/messages";
import {
  normalizePhone,
  phoneToEmail,
  validatePasswordForAuth,
  validatePhoneForAuth,
  validateEmailForAuth,
} from "@/lib/auth/phone-auth";
import { Box } from "@/components/ui/box";
import { AuthLegalConsent } from "@/components/auth/auth-legal-consent";
import { PhoneInput } from "@/components/auth/phone-input";
import {
  AuthMethodSwitch,
  type AuthMethod,
} from "@/components/auth/auth-method-switch";
import { StudentIdImageUpload } from "@/components/tutor/student-id-image-upload";
import {
  normalizeStudentIdNumber,
} from "@/lib/tutor/student-id-number";
import { validateTutorRegistrationFields } from "@/lib/auth/tutor-register-server";

export default function RegisterPage() {
  const router = useRouter();
  const [method, setMethod] = useState<AuthMethod>("phone");
  const [role, setRole] = useState<UserRole>("parent");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [school, setSchool] = useState("");
  const [studentIdNumber, setStudentIdNumber] = useState("");
  const [studentIdFile, setStudentIdFile] = useState<File | null>(null);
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
    }

    const passwordError = validatePasswordForAuth(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (role === "tutor") {
      const tutorFieldError = validateTutorRegistrationFields({
        school,
        studentIdNumber,
        hasStudentIdFile: !!studentIdFile,
      });
      if (tutorFieldError) {
        setError(tutorFieldError);
        return;
      }
    }

    setLoading(true);
    setError("");

    const defaultName =
      displayName.trim() ||
      (method === "phone" && profilePhone
        ? role === "tutor"
          ? `同学${profilePhone.slice(-4)}`
          : `家长${profilePhone.slice(-4)}`
        : authEmail.split("@")[0]);

    try {
      if (method === "phone") {
        if (role === "tutor") {
          const body = new FormData();
          body.append("phone", profilePhone!);
          body.append("password", password);
          body.append("displayName", defaultName);
          body.append("school", school.trim());
          body.append("studentIdNumber", normalizeStudentIdNumber(studentIdNumber));
          body.append("file", studentIdFile!);

          const res = await fetch("/api/auth/register-phone", {
            method: "POST",
            body,
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data.error || "注册失败");
            setLoading(false);
            return;
          }
          router.push("/auth/login?registered=1");
          router.refresh();
          setLoading(false);
          return;
        }

        const res = await fetch("/api/auth/register-phone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: profilePhone,
            password,
            role,
            displayName: defaultName,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "注册失败");
          setLoading(false);
          return;
        }
        router.push("/auth/login?registered=1");
        router.refresh();
        setLoading(false);
        return;
      }

      const { data: signUpData, error: authError } = await supabase.auth.signUp({
        email: authEmail,
        password,
        options: {
          data: {
            role,
            display_name: defaultName,
          },
          emailRedirectTo: getAuthCallbackUrl("/"),
        },
      });

      if (authError) {
        const msg = authError.message;
        if (msg.toLowerCase().includes("database error")) {
          setError(
            "注册时数据库写入失败。请在 Supabase SQL Editor 执行 schema 中的 profiles 策略后重试。"
          );
        } else {
          setError(getAuthErrorMessage(authError));
        }
        setLoading(false);
        return;
      }

      if (isDuplicateSignUp(signUpData.user)) {
        setError("该邮箱已注册，请直接登录");
        setLoading(false);
        return;
      }

      if (signUpData.user) {
        const { error: profileError } = await ensureProfile(supabase, signUpData.user.id, {
          email: signUpData.user.email ?? authEmail,
          phone: null,
          role,
          displayName: defaultName,
        });
        if (profileError) {
          console.warn("ensureProfile:", profileError.message);
        }

        if (role === "tutor" && signUpData.session && studentIdFile) {
          try {
            await syncSessionToServer(signUpData.session);
          } catch (syncErr) {
            setError(
              syncErr instanceof Error
                ? `${syncErr.message}（请登录后在「学生认证」中补传学生证）`
                : "登录状态同步失败，请登录后在「学生认证」中补传学生证"
            );
            setLoading(false);
            return;
          }

          const verifyBody = new FormData();
          verifyBody.append("school", school.trim());
          verifyBody.append("studentIdNumber", normalizeStudentIdNumber(studentIdNumber));
          verifyBody.append("file", studentIdFile);

          const verifyRes = await fetch("/api/tutor/student-id", {
            method: "POST",
            body: verifyBody,
            credentials: "include",
          });
          const verifyData = await verifyRes.json().catch(() => ({}));
          if (!verifyRes.ok) {
            setError(
              (verifyData as { error?: string }).error ||
                "账号已创建，但学生证保存失败。请登录后在「学生认证」中补传。"
            );
            setLoading(false);
            return;
          }
        } else if (role === "tutor" && !signUpData.session) {
          await supabase.auth.signOut();
          router.push("/auth/login?confirm=1&tutor_verify=1");
          router.refresh();
          setLoading(false);
          return;
        }
      }

      if (signUpData.session) {
        await supabase.auth.signOut();
      }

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
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-2xl">
            注册<span className="text-[#00BE6E]">优学家教</span>
          </CardTitle>
          <CardDescription>
            {method === "phone"
              ? "手机号注册，无需短信验证码"
              : "邮箱注册（需查收验证邮件，仅旧流程兼容）"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthMethodSwitch method={method} onChange={setMethod} className="mb-5" />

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
            {method === "phone" ? (
              <Box className="space-y-2">
                <Label htmlFor="phone">手机号</Label>
                <PhoneInput
                  id="phone"
                  value={phone}
                  onChange={setPhone}
                  autoComplete="tel-national"
                />
                <p className="text-xs text-gray-400">
                  中国大陆 11 位手机号，注册后使用该号码登录
                </p>
              </Box>
            ) : (
              <>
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
                <Box className="space-y-2">
                  <Label htmlFor="displayName">昵称（选填）</Label>
                  <Input
                    id="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="您的称呼"
                    className="h-12 rounded-xl border-gray-200/80 bg-[#f7f7f7]"
                  />
                </Box>
              </>
            )}

            {role === "tutor" && (
              <>
                <Box className="space-y-2">
                  <Label htmlFor="school">学校 *</Label>
                  <Input
                    id="school"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="与学生证上的学校一致"
                    className="h-12 rounded-xl border-gray-200/80 bg-[#f7f7f7]"
                  />
                </Box>
                <Box className="space-y-2">
                  <Label htmlFor="studentIdNumber">学号 *</Label>
                  <Input
                    id="studentIdNumber"
                    value={studentIdNumber}
                    onChange={(e) =>
                      setStudentIdNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="10 位数字，如 2024402181"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="off"
                    className="h-12 rounded-xl border-gray-200/80 bg-[#f7f7f7]"
                  />
                </Box>
                <Box className="space-y-2">
                  <Label>学生证照片 *</Label>
                  <StudentIdImageUpload
                    disabled={loading}
                    onFileChange={setStudentIdFile}
                  />
                  <p className="text-xs text-gray-400">
                    注册时需上传学生证，客服审核通过后将显示「学校已认证」。
                  </p>
                </Box>
              </>
            )}

            <Box className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 位"
                autoComplete="new-password"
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
              {loading ? "注册中…" : method === "phone" ? "手机号注册" : "邮箱注册"}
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
