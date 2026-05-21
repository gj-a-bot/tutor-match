"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/hooks/use-user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GRADES, REGIONS } from "@/lib/constants";
import { SubjectSelectOptions } from "@/components/search/subject-select-options";
import type { TeachingMode } from "@/types/database";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

export default function NewRequestPage() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading } = useUser();
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    subject: "",
    grade: "",
    region: "",
    teaching_mode: "both" as TeachingMode,
    budget_min: "",
    budget_max: "",
    schedule: "",
    description: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError("");

    const { error: insertError } = await supabase.from("parent_requests").insert({
      user_id: user.id,
      subject: form.subject,
      grade: form.grade,
      region: form.region,
      teaching_mode: form.teaching_mode,
      budget_min: form.budget_min ? parseInt(form.budget_min, 10) : null,
      budget_max: form.budget_max ? parseInt(form.budget_max, 10) : null,
      schedule: form.schedule || null,
      description: form.description,
      status: "pending",
    });

    setSaving(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    router.push("/requests");
    router.refresh();
  };

  if (authLoading || profileLoading) {
    return (
      <Box className="mx-auto max-w-2xl px-4 py-8 lg:px-8">
        <h1 className="text-2xl font-bold text-boss-dark mb-8">发布学习需求</h1>
        <ProfileFormSkeleton />
      </Box>
    );
  }
  if (!user) return <Box className="p-8 text-center">请先登录</Box>;
  if (profile?.role !== "parent") {
    return <Box className="p-8 text-center">仅家长可发布需求</Box>;
  }

  return (
    <Box className="mx-auto max-w-2xl px-4 py-8 lg:px-8">
      <h1 className="text-2xl font-bold text-boss-dark mb-8">发布学习需求</h1>
      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border bg-white p-6 shadow-card">
        <Box className="space-y-2">
          <Label>学习方向 *</Label>
          <Select value={form.subject} onValueChange={(v) => setForm({ ...form, subject: v })}>
            <SelectTrigger>
              <SelectValue placeholder="选择方向" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SubjectSelectOptions />
            </SelectContent>
          </Select>
        </Box>
        <Box className="space-y-2">
          <Label>年级 *</Label>
          <Select value={form.grade} onValueChange={(v) => setForm({ ...form, grade: v })}>
            <SelectTrigger>
              <SelectValue placeholder="选择年级" />
            </SelectTrigger>
            <SelectContent>
              {GRADES.map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Box>
        <Box className="space-y-2">
          <Label>区域 *</Label>
          <Select value={form.region} onValueChange={(v) => setForm({ ...form, region: v })}>
            <SelectTrigger>
              <SelectValue placeholder="选择区域" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {REGIONS.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Box>
        <Box className="space-y-2">
          <Label>授课方式</Label>
          <Select
            value={form.teaching_mode}
            onValueChange={(v) => setForm({ ...form, teaching_mode: v as TeachingMode })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="online">线上</SelectItem>
              <SelectItem value="offline">线下</SelectItem>
              <SelectItem value="both">线上/线下</SelectItem>
            </SelectContent>
          </Select>
        </Box>
        <Box className="grid grid-cols-2 gap-4">
          <Box className="space-y-2">
            <Label>预算下限 (元/时)</Label>
            <Input
              type="number"
              value={form.budget_min}
              onChange={(e) => setForm({ ...form, budget_min: e.target.value })}
            />
          </Box>
          <Box className="space-y-2">
            <Label>预算上限 (元/时)</Label>
            <Input
              type="number"
              value={form.budget_max}
              onChange={(e) => setForm({ ...form, budget_max: e.target.value })}
            />
          </Box>
        </Box>
        <Box className="space-y-2">
          <Label>上课时间</Label>
          <Input
            value={form.schedule}
            onChange={(e) => setForm({ ...form, schedule: e.target.value })}
            placeholder="例如：每周六下午"
          />
        </Box>
        <Box className="space-y-2">
          <Label>需求描述 *</Label>
          <Textarea
            required
            rows={5}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="请描述学生情况、辅导目标等…"
          />
        </Box>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button
          type="submit"
          variant="boss"
          disabled={saving || !form.subject || !form.grade || !form.region || !form.description}
        >
          {saving ? "提交中…" : "提交审核"}
        </Button>
      </form>
    </Box>
  );
}
