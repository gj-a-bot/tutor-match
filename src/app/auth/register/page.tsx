"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";
import { getAuthExceptionMessage } from "@/lib/auth/messages";
import {
  normalizePhone,
  validatePasswordForAuth,
  validatePhoneForAuth,
} from "@/lib/auth/phone-auth";
import { Box } from "@/components/ui/box";
import { AuthLegalConsent } from "@/components/auth/auth-legal-consent";
import { PhoneInput } from "@/components/auth/phone-input";
import { StudentIdImageUpload } from "@/components/tutor/student-id-image-upload";
import { normalizeStudentIdNumber, STUDENT_ID_MAX_LENGTH } from "@/lib/tutor/student-id-number";
import { validateTutorRegistrationFields } from "@/lib/auth/tutor-register-server";
import {
  ParentOrgCertSection,
  type ParentOrgCertState,
} from "@/components/auth/parent-org-cert-section";
import { validateParentOrgRegistrationFields } from "@/lib/auth/parent-org-register-validation";

const EMPTY_ORG_CERT: ParentOrgCertState = {
  enabled: false,
  orgName: "",
  licenseFile: null,
  authorizationFile: null,
};

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("parent");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [school, setSchool] = useState("");
  const [studentIdNumber, setStudentIdNumber] = useState("");
  const [studentIdFile, setStudentIdFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [orgCert, setOrgCert] = useState<ParentOrgCertState>(EMPTY_ORG_CERT);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) {
      setError("请先阅读并勾选同意《用户协议》和《用户隐私协议》");
      return;
    }

    const phoneError = validatePhoneForAuth(phone);
    if (phoneError) {
      setError(phoneError);
      return;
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

    if (role === "parent" && orgCert.enabled) {
      const orgError = validateParentOrgRegistrationFields({
        orgCertEnabled: true,
        orgName: orgCert.orgName,
        hasLicense: !!orgCert.licenseFile,
        hasAuthorization: !!orgCert.authorizationFile,
      });
      if (orgError) {
        setError(orgError);
        return;
      }
    }

    setLoading(true);
    setError("");

    const profilePhone = normalizePhone(phone);
    const defaultName =
      role === "tutor"
        ? `同学${profilePhone.slice(-4)}`
        : orgCert.enabled && orgCert.orgName.trim()
          ? orgCert.orgName.trim()
          : `家长${profilePhone.slice(-4)}`;

    try {
      if (role === "tutor") {
        const body = new FormData();
        body.append("phone", profilePhone);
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
      } else if (orgCert.enabled) {
        const body = new FormData();
        body.append("role", "parent");
        body.append("phone", profilePhone);
        body.append("password", password);
        body.append("displayName", defaultName);
        body.append("orgCertEnabled", "1");
        body.append("orgName", orgCert.orgName.trim());
        body.append("licenseFile", orgCert.licenseFile!);
        body.append("authorizationFile", orgCert.authorizationFile!);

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
      } else {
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
      }

      router.push("/auth/login?registered=1");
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
          <CardDescription>手机号注册，无需短信验证码</CardDescription>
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
                onClick={() => {
                  setRole(item.value);
                  if (item.value === "tutor") setOrgCert(EMPTY_ORG_CERT);
                }}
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

            {role === "parent" && (
              <ParentOrgCertSection
                disabled={loading}
                value={orgCert}
                onChange={setOrgCert}
                onError={setError}
              />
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
                      setStudentIdNumber(
                        normalizeStudentIdNumber(e.target.value).slice(
                          0,
                          STUDENT_ID_MAX_LENGTH
                        )
                      )
                    }
                    placeholder="请填写学生证上的学号"
                    maxLength={STUDENT_ID_MAX_LENGTH}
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
              {loading ? "注册中…" : "手机号注册"}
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
