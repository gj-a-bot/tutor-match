"use client";

import Link from "next/link";
import {
  BookOpen,
  ExternalLink,
  Lightbulb,
  ListChecks,
  Search,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { XIAO_YOU_NAME } from "@/lib/constants/ai";
import type { PrepAssistantResult } from "@/types/ai";

interface PrepAssistantResultViewProps {
  result: PrepAssistantResult;
  onReset?: () => void;
}

export function PrepAssistantResultView({
  result,
  onReset,
}: PrepAssistantResultViewProps) {
  const { lessonPlan, resources, disclaimer } = result;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#00BE6E]/20 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Target className="h-5 w-5 text-[#00BE6E]" />
          <h2 className="text-base font-bold text-gray-900">AI 备课教案</h2>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-800">教学目标</h3>
            <ul className="space-y-1.5">
              {lessonPlan.objectives.map((item) => (
                <li key={item} className="flex gap-2 text-sm text-gray-600">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00BE6E]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {lessonPlan.keyPoints.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-gray-800">重点</h3>
              <div className="flex flex-wrap gap-2">
                {lessonPlan.keyPoints.map((item) => (
                  <Badge key={item} variant="gray" className="bg-[#E8FFF3] text-[#00A35C]">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {lessonPlan.difficulties.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-gray-800">难点</h3>
              <div className="flex flex-wrap gap-2">
                {lessonPlan.difficulties.map((item) => (
                  <Badge key={item} variant="gray" className="bg-amber-50 text-amber-800">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-800">
              <ListChecks className="h-4 w-4" />
              教学步骤
            </h3>
            <ol className="space-y-3">
              {lessonPlan.steps.map((step, index) => (
                <li
                  key={`${step.title}-${index}`}
                  className="rounded-xl border border-gray-100 bg-gray-50/80 p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#00BE6E] text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <span className="font-medium text-gray-900">{step.title}</span>
                    {step.duration && (
                      <span className="text-xs text-gray-400">{step.duration}</span>
                    )}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{step.content}</p>
                </li>
              ))}
            </ol>
          </div>

          {lessonPlan.exercises.length > 0 && (
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                <BookOpen className="h-4 w-4" />
                课堂练习
              </h3>
              <div className="space-y-2">
                {lessonPlan.exercises.map((exercise, index) => (
                  <div
                    key={`${exercise.question}-${index}`}
                    className="rounded-xl border border-gray-100 p-3"
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-400">
                        练习 {index + 1}
                      </span>
                      <Badge variant="gray">{exercise.difficulty}</Badge>
                    </div>
                    <p className="text-sm text-gray-700">{exercise.question}</p>
                    {exercise.hint && (
                      <p className="mt-1 text-xs text-gray-500">提示：{exercise.hint}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-[#F9A825]/20 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Search className="h-5 w-5 text-[#F9A825]" />
          <h2 className="text-base font-bold text-gray-900">资源推荐</h2>
        </div>

        <div className="space-y-3">
          {resources.sites.map((site) => (
            <a
              key={site.url}
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 rounded-xl border border-gray-100 p-3 transition-colors hover:border-[#F9A825]/40 hover:bg-[#FFF8E1]/40"
            >
              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#F9A825]" />
              <div className="min-w-0">
                <p className="font-medium text-gray-900">{site.name}</p>
                <p className="mt-0.5 text-sm text-gray-500">{site.description}</p>
              </div>
            </a>
          ))}
        </div>

        {resources.searchKeywords.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-800">
              <Lightbulb className="h-4 w-4 text-[#F9A825]" />
              搜索关键词
            </p>
            <div className="flex flex-wrap gap-2">
              {resources.searchKeywords.map((keyword) => (
                <span
                  key={keyword}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600"
                >
                  {keyword}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {disclaimer && (
        <p className="rounded-xl bg-gray-50 px-3 py-2 text-xs leading-relaxed text-gray-500">
          {disclaimer}
        </p>
      )}

      {onReset && (
        <Button
          type="button"
          variant="outline"
          className="min-h-[48px] w-full rounded-xl"
          onClick={onReset}
        >
          重新生成
        </Button>
      )}
    </div>
  );
}

export function PrepAssistantLoginPrompt({ redirect = "/ai" }: { redirect?: string }) {
  return (
    <div className="rounded-2xl border bg-white p-6 text-center shadow-sm">
      <p className="text-sm text-gray-600">登录大学生账号后可使用{XIAO_YOU_NAME}备课</p>
      <Link href={`/auth/login?redirect=${encodeURIComponent(redirect)}`}>
        <Button variant="boss" className="mt-4 min-h-[48px] rounded-xl px-8">
          登录 / 注册
        </Button>
      </Link>
    </div>
  );
}
