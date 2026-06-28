"use client";

import { useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Box } from "@/components/ui/box";
import { OrgCertFileUpload } from "@/components/auth/org-cert-file-upload";
import {
  ORG_AUTHORIZATION_TEMPLATE_URL,
  ORG_CERT_BENEFITS,
  ORG_CERT_INSTRUCTIONS,
} from "@/lib/constants/org-cert";
import { validateParentOrgRegistrationFields } from "@/lib/auth/parent-org-register-validation";
import type { Profile } from "@/types/database";

export function ParentOrgCertForm({
  profile,
  onSuccess,
}: {
  profile: Profile;
  onSuccess?: () => void;
}) {
  const [orgName, setOrgName] = useState(profile.org_name ?? "");
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [authorizationFile, setAuthorizationFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const submit = async () => {
    setError("");
    setMessage("");

    const fieldError = validateParentOrgRegistrationFields({
      orgCertEnabled: true,
      orgName,
      hasLicense: !!licenseFile,
      hasAuthorization: !!authorizationFile,
    });
    if (fieldError) {
      setError(fieldError);
      return;
    }

    setSaving(true);
    try {
      const body = new FormData();
      body.append("orgName", orgName.trim());
      body.append("licenseFile", licenseFile!);
      body.append("authorizationFile", authorizationFile!);

      const res = await fetch("/api/parent/org-cert", {
        method: "POST",
        body,
        credentials: "include",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; success?: boolean };

      if (!res.ok) {
        setError(data.error || "提交失败，请稍后重试");
        return;
      }

      setMessage("材料已提交，平台审核通过后将显示「机构认证」标识并开通机构发布权限。");
      setLicenseFile(null);
      setAuthorizationFile(null);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败，请稍后重试");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4" data-no-pull>
      <Box className="rounded-lg bg-[#E8FFF3] p-3 text-sm text-[#00A35C]">
        上传营业执照与盖章授权书，仅用于平台审核，不会向其他用户公开展示原件。
      </Box>

      <Box className="space-y-2">
        <Label htmlFor="org-cert-name">机构名称 *</Label>
        <Input
          id="org-cert-name"
          required
          maxLength={100}
          className="min-h-[48px] rounded-xl"
          value={orgName}
          onChange={(e) => setOrgName(e.target.value)}
          placeholder="与营业执照一致的机构全称"
        />
      </Box>

      <Box className="rounded-xl border border-[#00BE6E]/20 bg-[#E8FFF3]/40 p-3">
        <p className="text-xs font-semibold text-[#006B3D] mb-2">授权委托书</p>
        <ol className="list-decimal space-y-1 pl-4 text-xs text-gray-700">
          {ORG_CERT_INSTRUCTIONS.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
        <Link
          href={ORG_AUTHORIZATION_TEMPLATE_URL}
          download
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-medium text-[#00A35C] shadow-sm hover:bg-gray-50"
        >
          <Download className="h-3.5 w-3.5" />
          下载《授权委托书》模板
        </Link>
      </Box>

      <OrgCertFileUpload
        label="营业执照 *"
        disabled={saving}
        file={licenseFile}
        onFileChange={setLicenseFile}
      />
      <OrgCertFileUpload
        label="盖章后的授权委托书 *"
        disabled={saving}
        file={authorizationFile}
        onFileChange={setAuthorizationFile}
      />

      <ul className="space-y-1 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-600">
        {ORG_CERT_BENEFITS.map((b) => (
          <li key={b}>· {b}</li>
        ))}
      </ul>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-[#00A35C]">{message}</p>}

      <Button
        type="button"
        variant="boss"
        className="min-h-[48px] w-full sm:w-auto"
        disabled={saving}
        onClick={() => void submit()}
      >
        {saving ? "提交中…" : "提交机构认证"}
      </Button>
    </div>
  );
}
