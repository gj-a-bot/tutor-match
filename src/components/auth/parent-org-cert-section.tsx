"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Box } from "@/components/ui/box";
import { OrgCertFileUpload } from "@/components/auth/org-cert-file-upload";
import {
  ORG_AUTHORIZATION_TEMPLATE_URL,
  ORG_CERT_BENEFITS,
  ORG_CERT_INSTRUCTIONS,
} from "@/lib/constants/org-cert";
import { validateParentOrgRegistrationFields } from "@/lib/auth/parent-org-register-validation";

export type ParentOrgCertState = {
  enabled: boolean;
  orgName: string;
  licenseFile: File | null;
  authorizationFile: File | null;
};

export function ParentOrgCertSection({
  disabled,
  value,
  onChange,
  onError,
}: {
  disabled?: boolean;
  value: ParentOrgCertState;
  onChange: (next: ParentOrgCertState) => void;
  onError?: (msg: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ParentOrgCertState>(value);

  const openDialog = () => {
    setDraft(value);
    setOpen(true);
  };

  const filled =
    value.enabled &&
    !!value.orgName &&
    !!value.licenseFile &&
    !!value.authorizationFile;

  const confirmDraft = () => {
    const err = validateParentOrgRegistrationFields({
      orgCertEnabled: true,
      orgName: draft.orgName,
      hasLicense: !!draft.licenseFile,
      hasAuthorization: !!draft.authorizationFile,
    });
    if (err) {
      onError?.(err);
      return;
    }
    onChange({ ...draft, enabled: true });
    onError?.("");
    setOpen(false);
  };

  const disableCert = () => {
    onChange({
      enabled: false,
      orgName: "",
      licenseFile: null,
      authorizationFile: null,
    });
    onError?.("");
  };

  return (
    <>
      <Box className="space-y-2">
        <button
          type="button"
          disabled={disabled}
          onClick={openDialog}
          className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/80 px-4 py-3 text-left transition-colors hover:border-[#00BE6E]/40 hover:bg-[#E8FFF3]/30 disabled:opacity-60"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
            <Building2 className="h-5 w-5 text-[#00A35C]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-boss-dark">
              机构认证
              <span className="ml-1.5 text-xs font-normal text-gray-400">选填</span>
            </p>
            <p className="mt-0.5 text-xs text-gray-500">
              {filled
                ? `已填写：${value.orgName}，提交注册后将进入审核`
                : "教育机构可上传营业执照与授权书，审核通过后可发需求并显示专属标识"}
            </p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-gray-300" />
        </button>
        {filled && (
          <button
            type="button"
            disabled={disabled}
            className="text-xs text-gray-500 underline hover:text-gray-700"
            onClick={disableCert}
          >
            取消机构认证
          </button>
        )}
      </Box>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>机构认证（选填）</DialogTitle>
            <DialogDescription>
              审核通过后，您可在平台发布需求、联系学生，并显示「机构认证」专属标识。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <Box className="space-y-2">
              <Label htmlFor="orgName">机构名称 *</Label>
              <Input
                id="orgName"
                value={draft.orgName}
                onChange={(e) => setDraft((d) => ({ ...d, orgName: e.target.value }))}
                placeholder="与营业执照一致的机构全称"
                maxLength={100}
                className="h-11 rounded-xl border-gray-200/80 bg-[#f7f7f7]"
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
              disabled={disabled}
              file={draft.licenseFile}
              onFileChange={(f) => setDraft((d) => ({ ...d, licenseFile: f }))}
            />
            <OrgCertFileUpload
              label="盖章后的授权委托书 *"
              disabled={disabled}
              file={draft.authorizationFile}
              onFileChange={(f) => setDraft((d) => ({ ...d, authorizationFile: f }))}
            />

            <ul className="space-y-1 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-600">
              {ORG_CERT_BENEFITS.map((b) => (
                <li key={b}>· {b}</li>
              ))}
            </ul>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              暂不填写
            </Button>
            <Button type="button" variant="boss" onClick={confirmDraft}>
              确认
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
