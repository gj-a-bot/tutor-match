"use client";

import { useCallback, useEffect, useState } from "react";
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
import { REGIONS, TAGS, GENDER_OPTIONS } from "@/lib/constants";
import { SUBJECT_GROUPS } from "@/lib/constants/subjects";
import type { TeachingMode, TutorProfile } from "@/types/database";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";
import { StudentVerificationForm } from "@/components/tutor/student-verification-form";
import { TutorResumeReviewBanner } from "@/components/tutor/tutor-resume-review-status";
import { hasTutorResumeContentChanges } from "@/lib/tutor/resume-review-status";

export default function TutorEditPage() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading } = useUser();
  const supabase = createClient();
  const [existing, setExisting] = useState<TutorProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [onboarding, setOnboarding] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setOnboarding(new URLSearchParams(window.location.search).get("onboarding") === "1");
  }, []);

  const [form, setForm] = useState({
    name: "",
    school: "",
    major: "",
    grade: "",
    gender: "",
    subjects: [] as string[],
    experience: "",
    bio: "",
    hourly_rate: 80,
    available_times: "",
    regions: [] as string[],
    teaching_mode: "both" as TeachingMode,
    tags: [] as string[],
  });

  const reloadProfile = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("tutor_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error || !data) return;
      setExisting(data);
      setForm({
        name: data.name,
        school: data.school,
        major: data.major || "",
        grade: data.grade || "",
        gender: data.gender || "",
        subjects: data.subjects || [],
        experience: data.experience || "",
        bio: data.bio || "",
        hourly_rate: data.hourly_rate,
        available_times: data.available_times || "",
        regions: data.regions || [],
        teaching_mode: data.teaching_mode,
        tags: (data.tags || []).filter((t: string) =>
          (TAGS as readonly string[]).includes(t)
        ),
      });
    } catch (err) {
      console.warn("load tutor profile:", err);
    }
  }, [user, supabase]);

  useEffect(() => {
    void reloadProfile();
  }, [reloadProfile]);

  const toggleArray = (key: "subjects" | "regions" | "tags", value: string) => {
    setForm((prev) => {
      const arr = prev[key];
      return {
        ...prev,
        [key]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setMessage("");

    const needsReview = !existing || hasTutorResumeContentChanges(existing, form);
    const payload = {
      user_id: user.id,
      ...form,
      status: needsReview ? ("pending" as const) : existing.status,
    };

    const { error, data: saved } = existing
      ? await supabase
          .from("tutor_profiles")
          .update(payload)
          .eq("id", existing.id)
          .select("*")
          .single()
      : await supabase.from("tutor_profiles").insert(payload).select("*").single();

    setSaving(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    if (saved) setExisting(saved);
    setMessage(
      !existing
        ? "简历已提交审核，管理员通过后即可投递。"
        : needsReview
          ? "已保存并提交审核，通过后可在「找需求」中投递。"
          : "已保存。简历内容未变更，审核状态保持不变。"
    );
    router.refresh();
    if (!existing && onboarding) {
      router.push("/requests");
    }
  };

  if (authLoading || profileLoading) {
    return (
      <Box className="mx-auto max-w-2xl px-4 py-8 lg:px-8">
        <h1 className="text-2xl font-bold text-boss-dark mb-8">编辑个人主页</h1>
        <ProfileFormSkeleton />
      </Box>
    );
  }

  if (!user || profile?.role !== "tutor") {
    return (
      <Box className="p-8 text-center">
        <p className="text-gray-500">请以大学生身份登录后编辑简历</p>
      </Box>
    );
  }

  return (
    <Box className="mx-auto max-w-2xl px-4 py-6 pb-28 lg:px-8 lg:py-8 lg:pb-12">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold text-boss-dark">
          {existing ? "我的简历" : "创建简历"}
        </h1>
      </div>
      <TutorResumeReviewBanner profile={existing} className="mb-4" />
      <p className="text-gray-500 mb-4 text-sm">
        填写完整简历并提交审核，管理员通过后即可向家长需求投递；修改内容后重新提交将再次进入审核。
      </p>
      {onboarding && (
        <Box className="mb-6 rounded-lg border border-[#00BE6E]/30 bg-[#E8FFF3] p-4 text-sm text-[#00A35C]">
          欢迎加入！请先完成以下简历，完成后即可在「找需求」中投递。
        </Box>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border bg-white p-6 shadow-card">
        <Box className="grid gap-4 sm:grid-cols-2">
          <Box className="space-y-2">
            <Label>姓名 *</Label>
            <Input
              required
              className="min-h-[48px] rounded-xl"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Box>
          <Box className="space-y-2">
            <Label>性别 *</Label>
            <Select
              value={form.gender || undefined}
              onValueChange={(v) => setForm({ ...form, gender: v })}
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
          <Box className="space-y-2">
            <Label>学校 *</Label>
            <Input
              required
              className="min-h-[48px] rounded-xl"
              value={form.school}
              onChange={(e) => setForm({ ...form, school: e.target.value })}
            />
          </Box>
          <Box className="space-y-2">
            <Label>专业</Label>
            <Input
              className="min-h-[48px] rounded-xl"
              value={form.major}
              onChange={(e) => setForm({ ...form, major: e.target.value })}
            />
          </Box>
          <Box className="space-y-2 sm:col-span-2">
            <Label>时薪 (元) *</Label>
            <Input
              type="number"
              required
              min={1}
              placeholder="例如 80，需填写正整数"
              className="min-h-[48px] rounded-xl"
              value={form.hourly_rate > 0 ? form.hourly_rate : ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  hourly_rate: parseInt(e.target.value, 10) || 0,
                })
              }
            />
            <p className="text-xs text-gray-500">
              未填写时薪的简历不会向家长展示具体价格，仅显示「薪资面议」
            </p>
          </Box>
        </Box>

        <Box className="space-y-4">
          <Label>擅长方向 *（可多选）</Label>
          {SUBJECT_GROUPS.map((group) => (
            <Box key={group.label} className="space-y-2">
              <p className="text-xs font-medium text-gray-500">{group.label}</p>
              <Box className="flex flex-wrap gap-2">
                {group.items.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleArray("subjects", s)}
                    className={`min-h-[40px] rounded-full px-3 py-2 text-sm border ${
                      form.subjects.includes(s)
                        ? "border-[#00BE6E] bg-[#E8FFF3] text-[#00A35C]"
                        : "border-gray-200 text-gray-600"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </Box>
            </Box>
          ))}
        </Box>

        <Box className="space-y-2">
          <Label>授课地区</Label>
          <Box className="flex flex-wrap gap-2">
            {REGIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggleArray("regions", c)}
                className={`min-h-[40px] rounded-full px-3 py-2 text-sm border ${
                  form.regions.includes(c)
                    ? "border-[#00BE6E] bg-[#E8FFF3] text-[#00A35C]"
                    : "border-gray-200 text-gray-600"
                }`}
              >
                {c}
              </button>
            ))}
          </Box>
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

        <Box className="space-y-2">
          <Label>个人简介（简介与教学经验至少填一项）*</Label>
          <Textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </Box>

        <Box className="space-y-2">
          <Label>学习 / 陪伴经验</Label>
          <Textarea rows={3} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
        </Box>

        <Box className="space-y-2">
          <Label>可配合时间 *</Label>
          <Input
            required
            value={form.available_times}
            onChange={(e) => setForm({ ...form, available_times: e.target.value })}
            placeholder="例如：周末全天、工作日晚上"
          />
        </Box>

        <Box className="space-y-2">
          <Label>标签</Label>
          <Box className="flex flex-wrap gap-2">
            {TAGS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => toggleArray("tags", t)}
                className={`min-h-[40px] rounded-full px-3 py-2 text-sm border ${
                  form.tags.includes(t)
                    ? "border-[#00BE6E] bg-[#E8FFF3] text-[#00A35C]"
                    : "border-gray-200 text-gray-600"
                }`}
              >
                {t}
              </button>
            ))}
          </Box>
        </Box>

        {message && <p className="text-sm text-[#00A35C]">{message}</p>}
        <Button
          type="submit"
          variant="boss"
          className="min-h-[48px] w-full rounded-xl"
          disabled={saving || form.subjects.length === 0 || !form.gender}
        >
          {saving ? "保存中…" : "提交审核"}
        </Button>
      </form>

      <Box className="mt-6 rounded-xl border border-dashed border-[#00BE6E]/40 bg-[#E8FFF3]/30 p-4 space-y-3 shadow-card">
        <div>
          <h2 className="font-semibold text-boss-dark mb-1">学生认证</h2>
          <p className="text-sm text-gray-600">
            上传学生证以核实在校身份，审核通过后展示「学校已认证」。保存后立即生效，无需等下方「提交审核」。
          </p>
        </div>
        <StudentVerificationForm
          tutorProfile={existing}
          defaultSchool={form.school}
          onSchoolChange={(school) => setForm((f) => ({ ...f, school }))}
          onSuccess={async (msg) => {
            setMessage(msg);
            await reloadProfile();
          }}
        />
      </Box>
    </Box>
  );
}
