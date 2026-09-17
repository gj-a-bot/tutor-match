"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Box } from "@/components/ui/box";
import { safeFetchJson } from "@/lib/api/request";
import {
  validateOrgRequestForm,
  ORG_REQUEST_REQUIRED_MESSAGE,
  ORG_REQUEST_TITLE_MAX,
  ORG_REQUEST_DESCRIPTION_MAX,
} from "@/lib/parent/validate-org-request-form";
import { mapParentRequestSubmitError } from "@/lib/parent/validate-request-form";
import type { OrgRequestAudience } from "@/types/database";
import { cn } from "@/lib/utils";

const AUDIENCE_COPY: Record<
  OrgRequestAudience,
  {
    title: string;
    hint: string;
    titlePlaceholder: string;
    descPlaceholder: string;
    submit: string;
  }
> = {
  tutor: {
    title: "发布招聘 / 兼职",
    hint: "面向大学生发布招聘、兼职或助教合作信息。审核通过后将出现在「找需求」市场，供学长学姐投递。",
    titlePlaceholder: "例如：招聘数学家教 3 名、暑期英语集训助教",
    descPlaceholder:
      "请逐条列出招聘要求，例如：\n" +
      "1. 需要几位老师、什么科目\n" +
      "2. 上课时间与地点\n" +
      "3. 薪资或合作方式\n" +
      "4. 联系方式或对接说明",
    submit: "提交招聘信息",
  },
  parent: {
    title: "面向家长发布",
    hint: "面向家长展示机构班课、托管或辅导服务。审核通过后，家长可在「找机构」中看到。",
    titlePlaceholder: "例如：小学数学一对一、周末托管班、中考冲刺营",
    descPlaceholder:
      "请介绍您的服务，例如：\n" +
      "1. 开设科目与适合年级\n" +
      "2. 上课形式（线上/线下）与地点\n" +
      "3. 班型、课时与费用说明\n" +
      "4. 咨询对接方式",
    submit: "提交给家长看",
  },
};

export function OrgNewRequestForm({
  audience: fixedAudience,
  allowAudienceSwitch = false,
}: {
  audience?: OrgRequestAudience;
  allowAudienceSwitch?: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState<OrgRequestAudience>(
    fixedAudience ?? "parent"
  );

  const copy = AUDIENCE_COPY[audience];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const validationError = validateOrgRequestForm({ title, description });
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      const { error: submitError } = await safeFetchJson<{ success?: boolean }>(
        "/api/parent/requests",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            is_org_request: true,
            org_audience: audience,
            title: title.trim(),
            description: description.trim(),
          }),
        },
        { timeoutMs: 20000, label: "发布需求", retries: 1 }
      );

      if (submitError) {
        setError(submitError.message || mapParentRequestSubmitError(submitError));
        return;
      }

      router.push("/my-requests");
      router.refresh();
    } catch (err) {
      setError(mapParentRequestSubmitError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {allowAudienceSwitch && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl border bg-white p-1.5 shadow-card">
          {(
            [
              { key: "tutor", label: "招聘大学生" },
              { key: "parent", label: "给家长看" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setAudience(item.key)}
              className={cn(
                "min-h-[44px] rounded-xl text-sm font-medium transition-colors",
                audience === item.key
                  ? "bg-[#1a56db] text-white"
                  : "text-gray-600 hover:bg-gray-50"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <Box className="rounded-2xl border border-[#1a56db]/20 bg-blue-50/40 px-4 py-3 text-sm text-[#1e40af]">
        {copy.hint}
      </Box>

      <Box className="rounded-2xl border bg-white p-4 shadow-card space-y-4">
        <Box className="space-y-2">
          <Label htmlFor="org-request-title">{copy.title}标题 *</Label>
          <Input
            id="org-request-title"
            required
            maxLength={ORG_REQUEST_TITLE_MAX}
            className="min-h-[48px] rounded-xl text-base"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={copy.titlePlaceholder}
          />
        </Box>

        <Box className="space-y-2">
          <Label htmlFor="org-request-desc">详情 *</Label>
          <Textarea
            id="org-request-desc"
            required
            rows={10}
            maxLength={ORG_REQUEST_DESCRIPTION_MAX}
            className="rounded-xl text-base min-h-[200px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={copy.descPlaceholder}
          />
          <p className="text-xs text-gray-400">
            至少 10 字，最多 {ORG_REQUEST_DESCRIPTION_MAX} 字
          </p>
        </Box>
      </Box>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button
        type="submit"
        variant="boss"
        className="w-full min-h-[52px] rounded-2xl text-base font-semibold"
        disabled={saving}
      >
        {saving ? "提交中…" : copy.submit}
      </Button>

      {!title.trim() || !description.trim() ? (
        <p className="text-center text-xs text-gray-400">{ORG_REQUEST_REQUIRED_MESSAGE}</p>
      ) : null}
    </form>
  );
}
