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

export function OrgNewRequestForm() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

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
      <Box className="rounded-2xl border border-[#1a56db]/20 bg-blue-50/40 px-4 py-3 text-sm text-[#1e40af]">
        机构认证账号发布需求：只需列出您的招聘/合作需求，无需填写时薪、周期等个人家长选项。客服审核通过后将公开展示。
      </Box>

      <Box className="rounded-2xl border bg-white p-4 shadow-card space-y-4">
        <Box className="space-y-2">
          <Label htmlFor="org-request-title">需求标题 *</Label>
          <Input
            id="org-request-title"
            required
            maxLength={ORG_REQUEST_TITLE_MAX}
            className="min-h-[48px] rounded-xl text-base"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：招聘数学家教 3 名、暑期英语集训助教"
          />
        </Box>

        <Box className="space-y-2">
          <Label htmlFor="org-request-desc">需求详情 *</Label>
          <Textarea
            id="org-request-desc"
            required
            rows={10}
            maxLength={ORG_REQUEST_DESCRIPTION_MAX}
            className="rounded-xl text-base min-h-[200px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              "请逐条列出您的需求，例如：\n" +
              "1. 需要几位老师、什么科目\n" +
              "2. 上课时间与地点\n" +
              "3. 薪资或合作方式\n" +
              "4. 联系方式或对接说明"
            }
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
        {saving ? "提交中…" : "提交机构需求"}
      </Button>

      {!title.trim() || !description.trim() ? (
        <p className="text-center text-xs text-gray-400">{ORG_REQUEST_REQUIRED_MESSAGE}</p>
      ) : null}
    </form>
  );
}
