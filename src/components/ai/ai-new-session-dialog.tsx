"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SUBJECT_GROUPS } from "@/lib/constants/subjects";
import { AI_GRADES } from "@/lib/constants/ai";
import { cn } from "@/lib/utils";

interface AiNewSessionDialogProps {
  onConfirm: (subject: string, grade?: string) => void;
  onCancel: () => void;
}

export function AiNewSessionDialog({
  onConfirm,
  onCancel,
}: AiNewSessionDialogProps) {
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div
        className="w-full max-w-lg rounded-t-3xl bg-white p-6 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-1 text-lg font-semibold text-gray-900">
          开始 AI 答疑
        </h2>
        <p className="mb-4 text-sm text-gray-500">
          选择学科，AI 会根据你的水平提供个性化辅导
        </p>

        {/* 学科选择 */}
        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            选择学科 <span className="text-red-500">*</span>
          </label>
          {SUBJECT_GROUPS.map((group) => (
            <div key={group.label} className="mb-3">
              <p className="mb-1.5 text-xs text-gray-400">{group.label}</p>
              <div className="flex flex-wrap gap-2">
                {group.items.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSubject(s)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm transition-all",
                      subject === s
                        ? "border-[#00BE6E] bg-[#00BE6E]/10 text-[#00BE6E] font-medium"
                        : "border-gray-200 text-gray-600 hover:border-gray-300"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* 年级选择 */}
        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            年级（可选）
          </label>
          <div className="flex flex-wrap gap-2">
            {AI_GRADES.map((g) => (
              <button
                key={g}
                onClick={() => setGrade(grade === g ? "" : g)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs transition-all",
                  grade === g
                    ? "border-[#F9A825] bg-[#FFF8E1] text-[#F9A825] font-medium"
                    : "border-gray-200 text-gray-500 hover:border-gray-300"
                )}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onCancel}
          >
            取消
          </Button>
          <Button
            className="flex-1 bg-[#00BE6E] hover:bg-[#00A35C]"
            disabled={!subject}
            onClick={() => onConfirm(subject, grade || undefined)}
          >
            开始答疑
          </Button>
        </div>
      </div>
    </div>
  );
}
