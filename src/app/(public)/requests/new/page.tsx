"use client";

import { useMemo, useState } from "react";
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
import { PLATFORM_FEE_RATE } from "@/lib/platform/request-pricing";
import { isVipParent } from "@/lib/platform/membership";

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
    hourly_rate: "",
    lesson_frequency_text: "",
    expected_duration_text: "",
    detailed_address: "",
    estimated_total: "",
    schedule: "",
    description: "",
  });

  const feePreview = useMemo(() => {
    const total = parseInt(form.estimated_total, 10);
    if (!total || total <= 0) return null;
    const platformServiceFee = Math.round(total * PLATFORM_FEE_RATE);
    return {
      estimatedTotalPrice: total,
      platformServiceFee,
      tutorExpectedIncome: total - platformServiceFee,
    };
  }, [form.estimated_total]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError("");

    const hourlyRate = parseInt(form.hourly_rate, 10);
    const estimatedTotal = form.estimated_total
      ? parseInt(form.estimated_total, 10)
      : null;

    const split =
      estimatedTotal && estimatedTotal > 0
        ? {
            estimatedTotalPrice: estimatedTotal,
            platformServiceFee: Math.round(estimatedTotal * PLATFORM_FEE_RATE),
            tutorExpectedIncome:
              estimatedTotal - Math.round(estimatedTotal * PLATFORM_FEE_RATE),
          }
        : null;

    const { error: insertError } = await supabase.from("parent_requests").insert({
      user_id: user.id,
      subject: form.subject,
      grade: form.grade,
      region: form.region,
      teaching_mode: form.teaching_mode,
      budget_min: hourlyRate,
      budget_max: hourlyRate,
      hourly_rate: hourlyRate,
      lesson_frequency_text: form.lesson_frequency_text.trim(),
      expected_duration_text: form.expected_duration_text.trim(),
      detailed_address: form.detailed_address.trim(),
      estimated_total_price: split?.estimatedTotalPrice ?? null,
      platform_service_fee: split?.platformServiceFee ?? null,
      tutor_expected_income: split?.tutorExpectedIncome ?? null,
      schedule: form.schedule || null,
      description: form.description,
      status: "pending",
    });

    setSaving(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    router.push(isVipParent(profile ?? null) ? "/requests" : "/my-interested-tutors");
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

        <Box className="rounded-lg border border-gray-100 bg-gray-50/80 p-4 space-y-4">
          <h2 className="text-sm font-semibold text-boss-dark">学习周期与地点</h2>
          <Box className="space-y-2">
            <Label>时薪 (元/时) *</Label>
            <Input
              type="number"
              min={1}
              required
              value={form.hourly_rate}
              onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
              placeholder="例如：60"
            />
          </Box>
          <Box className="space-y-2">
            <Label>上课频率 *</Label>
            <Input
              required
              value={form.lesson_frequency_text}
              onChange={(e) => setForm({ ...form, lesson_frequency_text: e.target.value })}
              placeholder="例如：每周一三五晚上、周末全天、考前集中辅导"
            />
          </Box>
          <Box className="space-y-2">
            <Label>预计持续时间 *</Label>
            <Input
              required
              value={form.expected_duration_text}
              onChange={(e) => setForm({ ...form, expected_duration_text: e.target.value })}
              placeholder="例如：持续到期末、一个暑假、长期"
            />
          </Box>
          <Box className="space-y-2">
            <Label>具体地点 *</Label>
            <Input
              required
              value={form.detailed_address}
              onChange={(e) => setForm({ ...form, detailed_address: e.target.value })}
              placeholder="例如：杭州市西湖区xx小区、凯里学院附近、线上"
            />
          </Box>
          <Box className="space-y-2">
            <Label>预计总预算 (元，选填)</Label>
            <Input
              type="number"
              min={1}
              value={form.estimated_total}
              onChange={(e) => setForm({ ...form, estimated_total: e.target.value })}
              placeholder="可填写您的心理总价，便于大学生评估"
            />
          </Box>
          {feePreview && (
            <Box className="rounded-lg border border-[#00BE6E]/25 bg-white p-3 space-y-1.5">
              <p className="text-base font-bold text-boss-dark">
                预计总费用：<span className="text-[#00BE6E]">¥{feePreview.estimatedTotalPrice}</span>
              </p>
              <p className="text-sm text-gray-600">
                平台服务保障费：¥{feePreview.platformServiceFee}
              </p>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                平台将抽取总费用的 {Math.round(PLATFORM_FEE_RATE * 100)}% 作为信息匹配、平台保障与客服撮合服务费
              </p>
            </Box>
          )}
        </Box>

        <Box className="space-y-2">
          <Label>具体上课时间（选填）</Label>
          <Input
            value={form.schedule}
            onChange={(e) => setForm({ ...form, schedule: e.target.value })}
            placeholder="例如：每周六下午、工作日晚上"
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
          disabled={
            saving ||
            !form.subject ||
            !form.grade ||
            !form.region ||
            !form.description ||
            !form.hourly_rate ||
            !form.lesson_frequency_text.trim() ||
            !form.expected_duration_text.trim() ||
            !form.detailed_address.trim()
          }
        >
          {saving ? "提交中…" : "提交审核"}
        </Button>
      </form>
    </Box>
  );
}
