"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
import { GRADES, REGIONS, GENDER_OPTIONS } from "@/lib/constants";
import { SubjectSelectOptions } from "@/components/search/subject-select-options";
import type { OrgRequestAudience, TeachingMode } from "@/types/database";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";
import { NumberStepper } from "@/components/ui/number-stepper";
import { AddressInput } from "@/components/parent/address-input";
import {
  calcRequestPricingFromWeeks,
  DURATION_WEEKS_MAX,
  endDateFromStartAndWeeks,
  formatCurrency,
  formatDateRange,
} from "@/lib/platform/request-pricing";
import { isVipParent, isOrgVerifiedParent } from "@/lib/platform/membership";
import { ParentPublishLimitsHint } from "@/components/parent/parent-publish-limits";
import { OrgNewRequestForm } from "@/components/parent/org-new-request-form";
import { TrialFeePolicyNotice } from "@/components/parent/trial-fee-policy-notice";
import { TRIAL_FEE_POLICY_ACK_REQUIRED } from "@/lib/platform/information-fee-policy";
import { safeFetchJson } from "@/lib/api/request";
import {
  isParentRequestFormComplete,
  mapParentRequestSubmitError,
  REQUIRED_FIELD_MESSAGE,
  validateParentRequestDurationWeeks,
  validateParentRequestStartDate,
} from "@/lib/parent/validate-request-form";
import { parseOrgRequestAudience } from "@/lib/parent/org-request";

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function NewRequestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile, authLoading, profileLoading } = useUser();
  const audienceParam = parseOrgRequestAudience(searchParams.get("audience"));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ackTrialFeePolicy, setAckTrialFeePolicy] = useState(false);

  const [form, setForm] = useState({
    subject: "",
    grade: "",
    child_gender: "",
    region: "",
    teaching_mode: "both" as TeachingMode,
    hourly_rate: "",
    weekly_hours: 2,
    start_date: todayIso(),
    duration_weeks: 4,
    detailed_address: "",
    schedule: "",
    description: "",
  });

  const startDateError = useMemo(
    () => validateParentRequestStartDate(form.start_date),
    [form.start_date]
  );

  const durationWeeksError = useMemo(
    () => validateParentRequestDurationWeeks(form.duration_weeks),
    [form.duration_weeks]
  );

  const computedEndDate = useMemo(
    () =>
      form.start_date && !startDateError && !durationWeeksError
        ? endDateFromStartAndWeeks(form.start_date, form.duration_weeks)
        : null,
    [form.start_date, form.duration_weeks, startDateError, durationWeeksError]
  );

  const feePreview = useMemo(() => {
    const hourlyRate = parseInt(form.hourly_rate, 10);
    if (!hourlyRate || hourlyRate <= 0 || form.weekly_hours < 1) return null;
    if (startDateError || durationWeeksError) return null;
    return calcRequestPricingFromWeeks({
      hourlyRate,
      weeklyHours: form.weekly_hours,
      durationWeeks: form.duration_weeks,
    });
  }, [
    form.hourly_rate,
    form.weekly_hours,
    form.duration_weeks,
    startDateError,
    durationWeeksError,
  ]);

  const periodError = startDateError ?? durationWeeksError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError("");

    if (periodError) {
      setError(periodError);
      return;
    }

    if (!isParentRequestFormComplete(form)) {
      setError(REQUIRED_FIELD_MESSAGE);
      return;
    }

    if (!ackTrialFeePolicy) {
      setError(TRIAL_FEE_POLICY_ACK_REQUIRED);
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
            subject: form.subject,
            grade: form.grade,
            child_gender: form.child_gender,
            region: form.region,
            teaching_mode: form.teaching_mode,
            hourly_rate: form.hourly_rate,
            weekly_hours: form.weekly_hours,
            start_date: form.start_date,
            duration_weeks: form.duration_weeks,
            detailed_address: form.detailed_address,
            schedule: form.schedule,
            description: form.description,
            ackTrialFeePolicy: true,
          }),
        },
        { timeoutMs: 20000, label: "发布需求", retries: 1 }
      );

      if (submitError) {
        setError(submitError.message || mapParentRequestSubmitError(submitError));
        return;
      }

      router.push(isVipParent(profile ?? null) ? "/requests" : "/my-interested-tutors");
      router.refresh();
    } catch (err) {
      setError(mapParentRequestSubmitError(err));
    } finally {
      setSaving(false);
    }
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

  if (isOrgVerifiedParent(profile)) {
    const audience: OrgRequestAudience = audienceParam ?? "parent";
    const isRecruitment = audience === "tutor";
    return (
      <Box className="mx-auto max-w-2xl px-4 py-6 pb-24 lg:px-8 lg:py-8">
        <h1 className="text-2xl font-bold text-boss-dark mb-2">
          {isRecruitment ? "发布招聘 / 兼职" : "面向家长发布"}
        </h1>
        <p className="text-sm text-gray-500 mb-4">
          {isRecruitment
            ? "发布后大学生可在「找需求」中看到并投递"
            : "发布后家长可在「找机构」中浏览您的服务信息"}
        </p>
        <OrgNewRequestForm
          audience={audience}
          allowAudienceSwitch={!audienceParam}
        />
      </Box>
    );
  }

  return (
    <Box className="mx-auto max-w-2xl px-4 py-6 pb-24 lg:px-8 lg:py-8">
      <h1 className="text-2xl font-bold text-boss-dark mb-2">发布学习需求</h1>
      <p className="text-sm text-gray-500 mb-4">
        填写时薪与上课周期后，平台将自动计算总费用（含 10% 信息费/平台保证金）
      </p>

      <ParentPublishLimitsHint />

      <form onSubmit={handleSubmit} className="space-y-5">
        <Box className="rounded-2xl border bg-white p-4 shadow-card space-y-4">
          <Box className="space-y-2">
            <Label>科目 / 学习方向 *</Label>
            <Select
              value={form.subject}
              onValueChange={(v) => setForm({ ...form, subject: v })}
            >
              <SelectTrigger className="min-h-[48px] rounded-xl">
                <SelectValue placeholder="例如：数学、英语、考研、编程" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SubjectSelectOptions />
              </SelectContent>
            </Select>
          </Box>

          <Box className="grid gap-4 sm:grid-cols-2">
            <Box className="space-y-2">
              <Label>年级 *</Label>
              <Select
                value={form.grade}
                onValueChange={(v) => setForm({ ...form, grade: v })}
              >
                <SelectTrigger className="min-h-[48px] rounded-xl">
                  <SelectValue placeholder="选择年级" />
                </SelectTrigger>
                <SelectContent>
                  {GRADES.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Box>
            <Box className="space-y-2">
              <Label>学生性别 *</Label>
              <Select
                value={form.child_gender || undefined}
                onValueChange={(v) => setForm({ ...form, child_gender: v })}
              >
                <SelectTrigger className="min-h-[48px] rounded-xl">
                  <SelectValue placeholder="请选择" />
                </SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Box>
            <Box className="space-y-2 sm:col-span-2">
              <Label>所在区域 *</Label>
              <Select
                value={form.region}
                onValueChange={(v) => setForm({ ...form, region: v })}
              >
                <SelectTrigger className="min-h-[48px] rounded-xl">
                  <SelectValue placeholder="选择区域" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {REGIONS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Box>
          </Box>

          <Box className="space-y-2">
            <Label>授课方式</Label>
            <Select
              value={form.teaching_mode}
              onValueChange={(v) =>
                setForm({ ...form, teaching_mode: v as TeachingMode })
              }
            >
              <SelectTrigger className="min-h-[48px] rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="online">线上</SelectItem>
                <SelectItem value="offline">线下</SelectItem>
                <SelectItem value="both">线上/线下</SelectItem>
              </SelectContent>
            </Select>
          </Box>

          <AddressInput
            value={form.detailed_address}
            onChange={(detailed_address) =>
              setForm({ ...form, detailed_address })
            }
          />
        </Box>

        <Box className="rounded-2xl border bg-white p-4 shadow-card space-y-4">
          <h2 className="text-sm font-semibold text-boss-dark">费用与周期</h2>

          <Box className="space-y-2">
            <Label>时薪（元/小时）*</Label>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              required
              className="min-h-[48px] rounded-xl text-lg"
              value={form.hourly_rate}
              onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
              placeholder="例如：80"
            />
          </Box>

          <Box className="space-y-2">
            <Label>每周上课 *</Label>
            <NumberStepper
              value={form.weekly_hours}
              onChange={(weekly_hours) => setForm({ ...form, weekly_hours })}
              min={1}
              max={40}
              unit="小时 / 周"
            />
          </Box>

          <Box className="space-y-2">
            <Label htmlFor="start_date">开始日期 *</Label>
            <Input
              id="start_date"
              type="date"
              required
              className="min-h-[48px] rounded-xl"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            />
          </Box>

          <Box className="space-y-2">
            <Label>计划上课周数 *</Label>
            <NumberStepper
              value={form.duration_weeks}
              onChange={(duration_weeks) => setForm({ ...form, duration_weeks })}
              min={1}
              max={DURATION_WEEKS_MAX}
              unit="周"
            />
            <p className="text-xs text-gray-500">
              请按整周填写，费用按「时薪 × 每周课时 × 周数」计算，避免出现小数周
            </p>
          </Box>

          {computedEndDate && (
            <p className="text-sm text-gray-600">
              预计周期：
              <span className="font-medium text-boss-dark">
                {formatDateRange(form.start_date, computedEndDate)}
              </span>
              <span className="text-gray-400">（共 {form.duration_weeks} 周）</span>
            </p>
          )}

          {periodError && (
            <p className="text-sm text-red-600">{periodError}</p>
          )}

          {feePreview && (
            <Box className="rounded-2xl border border-[#00BE6E]/25 bg-[#F6FFFB] p-4 space-y-2">
              <p className="text-xs text-gray-500">
                共 {form.duration_weeks} 周 · 每周 {form.weekly_hours} 小时 · 合计{" "}
                {form.duration_weeks * form.weekly_hours} 课时
              </p>
              <p className="text-base font-bold text-boss-dark">
                预计总费用：
                <span className="text-[#00BE6E]">
                  {formatCurrency(feePreview.estimatedTotalPrice)}
                </span>
              </p>
              <p className="text-sm text-gray-600">
                信息费（平台保证金，10%）：
                {formatCurrency(feePreview.platformServiceFee)}
              </p>
              <p className="text-sm font-medium text-boss-dark">
                大学生预计到手（按 0 星 10% 估算）：
                {formatCurrency(feePreview.tutorExpectedIncome)}
              </p>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                家长端固定收取总费用 10% 作为信息费（平台保证金）；大学生实际到手按 VIP
                家长评星结算（0 星 10% … 5 星 5%，多家长评分取平均后向下取整）
              </p>
            </Box>
          )}

          <TrialFeePolicyNotice
            estimatedTotalPrice={feePreview?.estimatedTotalPrice}
            showAckCheckbox
            acked={ackTrialFeePolicy}
            onAckChange={setAckTrialFeePolicy}
          />
        </Box>

        <Box className="rounded-2xl border bg-white p-4 shadow-card space-y-4">
          <Box className="space-y-2">
            <Label>具体上课时间（选填）</Label>
            <Input
              className="min-h-[44px] rounded-xl"
              value={form.schedule}
              onChange={(e) => setForm({ ...form, schedule: e.target.value })}
              placeholder="例如：周六下午、工作日晚上"
            />
          </Box>
          <Box className="space-y-2">
            <Label>需求描述 *</Label>
            <Textarea
              required
              rows={5}
              className="rounded-xl text-base"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="请描述学生情况、辅导目标、对老师的要求等…"
            />
          </Box>
        </Box>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button
          type="submit"
          variant="boss"
          className="w-full min-h-[52px] rounded-2xl text-base font-semibold"
          disabled={saving || Boolean(periodError) || !ackTrialFeePolicy}
        >
          {saving ? "提交中…" : "发布需求"}
        </Button>
      </form>
    </Box>
  );
}
