"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SUBJECT_GROUPS } from "@/lib/constants/subjects";
import {
  AI_GRADES,
  XIAO_YOU_NAME,
  XIAO_YOU_TITLE,
} from "@/lib/constants/ai";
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
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      onClick={onCancel}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl bg-white sm:max-h-[85vh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-6 pb-3 pt-6">
          <h2 className="mb-1 text-lg font-semibold text-gray-900">
            向{XIAO_YOU_NAME}提问
          </h2>
          <p className="text-sm text-gray-500">
            选择学科，{XIAO_YOU_NAME}会根据你的水平提供个性化辅导
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-1">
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
                      type="button"
                      onClick={() => setSubject(s)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm transition-all",
                        subject === s
                          ? "border-[#00BE6E] bg-[#00BE6E]/10 font-medium text-[#00BE6E]"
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

          <div className="mb-2">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              年级（可选）
            </label>
            <div className="flex flex-wrap gap-2">
              {AI_GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrade(grade === g ? "" : g)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-all",
                    grade === g
                      ? "border-[#F9A825] bg-[#FFF8E1] font-medium text-[#F9A825]"
                      : "border-gray-200 text-gray-500 hover:border-gray-300"
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-gray-100 px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={onCancel}>
              取消
            </Button>
            <Button
              className="flex-1 bg-[#00BE6E] hover:bg-[#00A35C]"
              disabled={!subject}
              onClick={() => onConfirm(subject, grade || undefined)}
            >
              开始提问
            </Button>
          </div>
          <p className="mt-2 text-center text-[11px] text-gray-400">
            {XIAO_YOU_TITLE} · 滑动上方区域可选择更多学科
          </p>
        </div>
      </div>
    </div>
  );
}
