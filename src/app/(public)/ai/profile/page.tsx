"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, Brain, TrendingUp, TrendingDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { ABILITY_LEVELS, LEARNING_STYLES, XIAO_YOU_NAME } from "@/lib/constants/ai";
import { AiVipBlocked } from "@/components/ai/ai-vip-blocked";
import { useUser } from "@/hooks/use-user";
import { getAiAccessDeniedReason } from "@/lib/ai/access";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import type { StudentAbilityProfile } from "@/types/ai";

export default function AbilityProfilePage() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading } = useUser();
  const accessDenied = getAiAccessDeniedReason(user, profile);
  const [profiles, setProfiles] = useState<StudentAbilityProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/ai/ability/profile");
        if (res.ok) {
          const data = await res.json();
          setProfiles(data.profiles ?? []);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (profile?.role === "tutor") {
      router.replace("/ai");
    }
  }, [profile?.role, router]);

  if (authLoading || profileLoading) {
    return (
      <div className="page-container px-4 py-8">
        <ProfileFormSkeleton />
      </div>
    );
  }

  if (profile?.role === "tutor") {
    return (
      <div className="page-container px-4 py-8">
        <ProfileFormSkeleton />
      </div>
    );
  }

  if (accessDenied) {
    return <AiVipBlocked reason={accessDenied} />;
  }

  return (
    <div className="page-container pb-24">
      {/* 头部 */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-gray-900">能力画像</h1>
          <p className="text-xs text-gray-400">
            基于与{XIAO_YOU_NAME}的对话自动分析
          </p>
        </div>
      </div>

      {loading ? (
        <div className="px-4 space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
          <Brain className="mb-3 h-12 w-12 text-gray-300" />
          <p className="mb-1 text-sm font-medium text-gray-600">
            暂无能力画像
          </p>
          <p className="text-xs text-gray-400">
            与{XIAO_YOU_NAME}聊满 5 轮后，系统会自动生成你的能力画像
          </p>
          <button
            onClick={() => router.push("/ai")}
            className="mt-4 rounded-full bg-[#00BE6E] px-6 py-2 text-sm text-white"
          >
            去开始答疑
          </button>
        </div>
      ) : (
        <div className="px-4 space-y-4">
          {profiles.map((profile) => (
            <AbilityCard key={profile.id} profile={profile} />
          ))}
        </div>
      )}
    </div>
  );
}

function AbilityCard({ profile }: { profile: StudentAbilityProfile }) {
  const knowledgePoints = profile.knowledge_points ?? {};
  const entries = Object.entries(knowledgePoints);

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4">
      {/* 学科标题 */}
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-800">
            {profile.subject}
          </h3>
          {profile.grade && (
            <p className="text-xs text-gray-400">{profile.grade}</p>
          )}
        </div>
        <div className="text-right text-xs text-gray-400">
          <p>对话 {profile.total_interactions} 轮</p>
          <p>画像版本 v{profile.profile_version}</p>
        </div>
      </div>

      {/* 学习风格 */}
      {profile.learning_style && (
        <div className="mb-3 inline-block rounded-full bg-purple-50 px-3 py-1 text-xs text-purple-600">
          学习风格：{LEARNING_STYLES[profile.learning_style] ?? profile.learning_style}
        </div>
      )}

      {/* 知识点掌握 */}
      {entries.length > 0 && (
        <div className="mb-3 space-y-2">
          <p className="text-xs font-medium text-gray-500">知识点掌握</p>
          {entries.map(([name, detail]) => (
            <div key={name} className="flex items-center gap-2">
              <span className="w-24 shrink-0 truncate text-xs text-gray-600">
                {name}
              </span>
              <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(detail.level / 5) * 100}%`,
                    backgroundColor:
                      detail.level <= 2
                        ? "#EF4444"
                        : detail.level <= 3
                          ? "#F59E0B"
                          : "#00BE6E",
                  }}
                />
              </div>
              <span className="w-10 text-xs text-gray-400">
                {ABILITY_LEVELS[detail.level] ?? `${detail.level}/5`}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 薄弱 / 强势 */}
      <div className="flex gap-3">
        {profile.weak_points.length > 0 && (
          <div className="flex-1 rounded-lg bg-red-50 p-2.5">
            <div className="mb-1 flex items-center gap-1 text-xs font-medium text-red-600">
              <TrendingDown className="h-3 w-3" />
              薄弱
            </div>
            <p className="text-xs text-red-500">
              {profile.weak_points.join("、")}
            </p>
          </div>
        )}
        {profile.strong_points.length > 0 && (
          <div className="flex-1 rounded-lg bg-green-50 p-2.5">
            <div className="mb-1 flex items-center gap-1 text-xs font-medium text-green-600">
              <TrendingUp className="h-3 w-3" />
              强势
            </div>
            <p className="text-xs text-green-500">
              {profile.strong_points.join("、")}
            </p>
          </div>
        )}
      </div>

      {/* 建议 */}
      {profile.summary && (
        <div className="mt-3 rounded-lg bg-blue-50 p-2.5">
          <p className="text-xs text-blue-600">💡 {profile.summary}</p>
        </div>
      )}
    </div>
  );
}
