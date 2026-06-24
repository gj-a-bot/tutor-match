"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SUBJECT_GROUPS } from "@/lib/constants/subjects";
import { AI_GRADES } from "@/lib/constants/ai";
import { cn } from "@/lib/utils";

export interface PrepAssistantFormValues {
  grade: string;
  subject: string;
  topic: string;
}

interface PrepAssistantFormProps {
  loading?: boolean;
  defaultValues?: Partial<PrepAssistantFormValues>;
  onSubmit: (values: PrepAssistantFormValues) => void;
}

export function PrepAssistantForm({
  loading,
  defaultValues,
  onSubmit,
}: PrepAssistantFormProps) {
  const [grade, setGrade] = useState(defaultValues?.grade ?? "");
  const [subject, setSubject] = useState(defaultValues?.subject ?? "");
  const [topic, setTopic] = useState(defaultValues?.topic ?? "");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (defaultValues?.grade) setGrade(defaultValues.grade);
    if (defaultValues?.subject) setSubject(defaultValues.subject);
  }, [defaultValues?.grade, defaultValues?.subject]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUBJECT_GROUPS;
    return SUBJECT_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((s) => s.toLowerCase().includes(q)),
    })).filter((group) => group.items.length > 0);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ grade, subject, topic: topic.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label>
          年级 <span className="text-red-500">*</span>
        </Label>
        <div className="flex flex-wrap gap-2">
          {AI_GRADES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(g)}
              className={cn(
                "min-h-[36px] rounded-full border px-3 py-1.5 text-xs transition-all touch-manipulation",
                grade === g
                  ? "border-[#F9A825] bg-[#FFF8E1] font-medium text-[#F9A825]"
                  : "border-gray-200 text-gray-500 active:bg-gray-50"
              )}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="prep-subject-search">
          科目 <span className="text-red-500">*</span>
        </Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            id="prep-subject-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索学科，如 数学、英语…"
            className="min-h-[44px] rounded-xl pl-9"
          />
        </div>
        {filteredGroups.map((group) => (
          <div key={group.label} className="pt-1">
            <p className="mb-2 text-xs font-medium text-gray-400">{group.label}</p>
            <div className="flex flex-wrap gap-2">
              {group.items.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSubject(s)}
                  className={cn(
                    "min-h-[40px] rounded-full border px-4 py-2 text-sm transition-all touch-manipulation",
                    subject === s
                      ? "border-[#00BE6E] bg-[#00BE6E]/10 font-medium text-[#00BE6E]"
                      : "border-gray-200 text-gray-600 active:bg-gray-50"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="prep-topic">
          章节 / 知识点 <span className="text-red-500">*</span>
        </Label>
        <Input
          id="prep-topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="如：一元二次方程求根、现在完成时、牛顿第二定律"
          className="min-h-[48px] rounded-xl"
          maxLength={200}
        />
        <p className="text-xs text-gray-400">尽量具体，生成结果会更贴合您的备课需求</p>
      </div>

      <Button
        type="submit"
        variant="boss"
        className="min-h-[48px] w-full rounded-xl text-base"
        disabled={loading || !grade || !subject || !topic.trim()}
      >
        {loading ? "小优正在生成…" : "让小优生成备课内容"}
      </Button>
    </form>
  );
}
