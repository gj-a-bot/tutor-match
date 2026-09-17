"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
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
import { OrgCertFileUpload } from "@/components/auth/org-cert-file-upload";
import { normalizeStudentIdNumber, STUDENT_ID_MAX_LENGTH } from "@/lib/tutor/student-id-number";
import { validateTutorRegistrationFields } from "@/lib/auth/tutor-register-server";
import { validateParentOrgRegistrationFields } from "@/lib/auth/parent-org-register-validation";
import {
  ORG_AUTHORIZATION_TEMPLATE_URL,
  ORG_CERT_BENEFITS,
  ORG_CERT_INSTRUCTIONS,
} from "@/lib/constants/org-cert";

type RegisterKind = "parent" | "tutor" | "org";

export default function RegisterPage() {
  const router = useRouter();
  const [kind, setKind] = useState<RegisterKind>("parent");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [school, setSchool] = useState("");
  const [studentIdNumber, setStudentIdNumber] = useState("");
  const [studentIdFile, setStudentIdFile] = useState<File | null>(null);
  const [orgName, setOrgName] = useState("");
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [authorizationFile, setAuthorizationFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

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

    if (kind === "tutor") {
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

    if (kind === "org") {
      const orgError = validateParentOrgRegistrationFields({
        orgCertEnabled: true,
        orgName,
        hasLicense: !!licenseFile,
        hasAuthorization: !!authorizationFile,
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
      kind === "tutor"
        ? `同学${profilePhone.slice(-4)}`
        : kind === "org"
          ? orgName.trim()
          : `家长${profilePhone.slice(-4)}`;

    try {
      if (kind === "tutor") {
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
      } else if (kind === "org") {
        const body = new FormData();
        body.append("role", "parent");
        body.append("phone", profilePhone);
        body.append("password", password);
        body.append("displayName", defaultName);
        body.append("orgCertEnabled", "1");
        body.append("orgName", orgName.trim());
        body.append("licenseFile", licenseFile!);
        body.append("authorizationFile", authorizationFile!);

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
            role: "parent",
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

      router.push(
        kind === "org"
          ? "/auth/login?registered=1&org=1"
          : "/auth/login?registered=1"
      );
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
          <Box className="mb-6 grid grid-cols-3 gap-2">
            {(
              [
                { value: "parent" as const, label: "家长", desc: "找大学生/机构" },
                { value: "tutor" as const, label: "大学生", desc: "接单辅导" },
                { value: "org" as const, label: "机构", desc: "招聘/招生" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setKind(item.value)}
                className={cn(
                  "rounded-xl border-2 p-3 text-left transition-all",
                  kind === item.value
                    ? item.value === "org"
                      ? "border-[#1a56db] bg-blue-50"
                      : "border-[#00BE6E] bg-[#E8FFF3]"
                    : "border-gray-100 hover:border-gray-200"
                )}
              >
                <p className="text-sm font-semibold text-boss-dark">{item.label}</p>
                <p className="mt-0.5 text-[11px] text-gray-500 leading-snug">{item.desc}</p>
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

            {kind === "org" && (
              <>
                <Box className="rounded-xl border border-[#1a56db]/20 bg-blue-50/50 px-3 py-2.5 text-xs text-[#1e40af] leading-relaxed">
                  注册时需上传营业执照与授权委托书。提交后即可用该账号登录，审核通过后开放发布招聘与机构服务。
                </Box>
                <Box className="space-y-2">
                  <Label htmlFor="orgName">机构名称 *</Label>
                  <Input
                    id="orgName"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="与营业执照一致的机构全称"
                    maxLength={100}
                    className="h-12 rounded-xl border-gray-200/80 bg-[#f7f7f7]"
                  />
                </Box>
                <Box className="rounded-xl border border-gray-100 bg-gray-50 p-3 space-y-2">
                  <p className="text-xs font-semibold text-gray-700">授权委托书说明</p>
                  <ol className="list-decimal space-y-1 pl-4 text-xs text-gray-600">
                    {ORG_CERT_INSTRUCTIONS.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ol>
                  <Link
                    href={ORG_AUTHORIZATION_TEMPLATE_URL}
                    download
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-medium text-[#1a56db] shadow-sm"
                  >
                    <Download className="h-3.5 w-3.5" />
                    下载《授权委托书》模板
                  </Link>
                </Box>
                <OrgCertFileUpload
                  label="营业执照 *"
                  disabled={loading}
                  file={licenseFile}
                  onFileChange={setLicenseFile}
                />
                <OrgCertFileUpload
                  label="盖章后的授权委托书 *"
                  disabled={loading}
                  file={authorizationFile}
                  onFileChange={setAuthorizationFile}
                />
                <ul className="space-y-1 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-600">
                  {ORG_CERT_BENEFITS.map((b) => (
                    <li key={b}>· {b}</li>
                  ))}
                </ul>
              </>
            )}

            {kind === "tutor" && (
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="至少 6 位"
                className="h-12 rounded-xl border-gray-200/80 bg-[#f7f7f7]"
              />
            </Box>

            <AuthLegalConsent
              checked={agreedToTerms}
              onCheckedChange={setAgreedToTerms}
            />

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              type="submit"
              variant="boss"
              className="w-full h-12 rounded-xl text-base"
              disabled={loading}
            >
              {loading
                ? "注册中…"
                : kind === "org"
                  ? "提交机构注册"
                  : "注册"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            已有账号？{" "}
            <Link href="/auth/login" className="font-medium text-[#00A35C]">
              去登录
            </Link>
          </p>
        </CardContent>
      </Card>
    </Box>
  );
}
