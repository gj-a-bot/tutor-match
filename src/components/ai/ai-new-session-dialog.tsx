"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const [query, setQuery] = useState("");

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUBJECT_GROUPS;
    return SUBJECT_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((s) => s.toLowerCase().includes(q)),
    })).filter((group) => group.items.length > 0);
  }, [query]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 sm:items-center"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-new-session-title"
    >
      <div
        className="flex h-[92dvh] max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-xl sm:h-auto sm:max-h-[85vh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 justify-center pt-3 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-gray-200" aria-hidden />
        </div>

        <div className="shrink-0 border-b border-gray-100 px-5 pb-3 pt-2 sm:px-6 sm:pt-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="ai-new-session-title"
                className="text-lg font-semibold text-gray-900"
              >
                向{XIAO_YOU_NAME}提问
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                选择学科，{XIAO_YOU_NAME}会根据你的水平提供个性化辅导
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100"
              aria-label="关闭"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索学科，如 数学、编程…"
              className="min-h-[44px] rounded-xl pl-9"
            />
          </div>
        </div>

        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-5 py-3 touch-pan-y sm:px-6"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              选择学科 <span className="text-red-500">*</span>
            </label>
            {filteredGroups.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400">
                没有匹配的学科，换个关键词试试
              </p>
            ) : (
              filteredGroups.map((group) => (
                <div key={group.label} className="mb-4">
                  <p className="mb-2 text-xs font-medium text-gray-400">
                    {group.label}
                  </p>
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
              ))
            )}
          </div>

          <div className="pb-2">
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
        </div>

        <div className="shrink-0 border-t border-gray-100 bg-white px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="min-h-[48px] flex-1 rounded-xl"
              onClick={onCancel}
            >
              取消
            </Button>
            <Button
              className="min-h-[48px] flex-1 rounded-xl bg-[#00BE6E] hover:bg-[#00A35C]"
              disabled={!subject}
              onClick={() => onConfirm(subject, grade || undefined)}
            >
              开始提问
            </Button>
          </div>
          <p className="mt-2 text-center text-[11px] text-gray-400">
            {XIAO_YOU_TITLE} · 上下滑动可选择更多学科
          </p>
        </div>
      </div>
    </div>
  );
}
