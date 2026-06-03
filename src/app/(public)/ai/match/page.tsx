"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, Target, Star, MapPin, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SUBJECT_GROUPS } from "@/lib/constants/subjects";
import { AiVipBlocked } from "@/components/ai/ai-vip-blocked";
import { useUser } from "@/hooks/use-user";
import { getAiAccessDeniedReason } from "@/lib/ai/access";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AiMatchRecommendation, MatchRecommendationTutor } from "@/types/ai";

export default function AiMatchPage() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading } = useUser();
  const accessDenied = getAiAccessDeniedReason(user, profile);
  const [subject, setSubject] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiMatchRecommendation | null>(null);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<AiMatchRecommendation[]>([]);

  // 加载历史推荐
  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/ai/match/recommend");
        if (res.ok) {
          const data = await res.json();
          setHistory(data.recommendations ?? []);
        }
      } catch {
        // 忽略
      }
    })();
  }, []);

  const handleMatch = async () => {
    if (!subject) return;
    setLoading(true);
    setMessage("");
    setResult(null);
    try {
      const res = await fetch("/api/ai/match/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? "匹配失败");
        return;
      }
      setResult(data.recommendation);
      if (!data.recommendation) {
        setMessage(data.message ?? "暂未找到匹配的学长");
      }
    } catch {
      setMessage("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || profileLoading) {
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
          <h1 className="text-lg font-bold text-gray-900">智能匹配</h1>
          <p className="text-xs text-gray-400">
            基于能力画像推荐最适合的学长
          </p>
        </div>
      </div>

      {/* 学科选择 */}
      <div className="px-4 mb-4">
        <p className="mb-2 text-sm font-medium text-gray-700">选择学科</p>
        <div className="flex flex-wrap gap-2">
          {SUBJECT_GROUPS.flatMap((g) => g.items).map((s) => (
            <button
              key={s}
              onClick={() => setSubject(s)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition-all",
                subject === s
                  ? "border-[#00BE6E] bg-[#00BE6E]/10 text-[#00BE6E] font-medium"
                  : "border-gray-200 text-gray-500"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* 匹配按钮 */}
      <div className="px-4 mb-5">
        <Button
          className="w-full bg-[#00BE6E] hover:bg-[#00A35C] h-11 rounded-xl"
          disabled={!subject || loading}
          onClick={handleMatch}
        >
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Target className="mr-2 h-4 w-4" />
          )}
          {loading ? "匹配中…" : "开始匹配"}
        </Button>
      </div>

      {/* 消息提示 */}
      {message && (
        <div className="mx-4 mb-4 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-700">
          {message}
        </div>
      )}

      {/* 匹配结果 */}
      {result && (
        <div className="px-4 mb-6">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">
            推荐结果（{result.match_count} 位）
          </h2>
          <div className="space-y-3">
            {(result.recommended_tutors as MatchRecommendationTutor[]).map(
              (tutor, i) => (
                <TutorMatchCard
                  key={tutor.tutor_profile_id}
                  tutor={tutor}
                  rank={i + 1}
                  onView={() => router.push(`/tutors/${tutor.tutor_profile_id}`)}
                />
              )
            )}
          </div>
        </div>
      )}

      {/* 历史推荐 */}
      {history.length > 0 && !result && (
        <div className="px-4">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">
            历史推荐
          </h2>
          <div className="space-y-2">
            {history.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-gray-100 bg-white p-3.5"
                onClick={() => {
                  setResult(rec);
                  setSubject(rec.subject);
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">
                    {rec.subject}
                  </span>
                  <span className="text-xs text-gray-400">
                    {rec.match_count} 位推荐
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TutorMatchCard({
  tutor,
  rank,
  onView,
}: {
  tutor: MatchRecommendationTutor;
  rank: number;
  onView: () => void;
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00BE6E]/10 text-sm font-bold text-[#00BE6E]">
          #{rank}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-gray-800">
              {tutor.name}
            </h3>
            <span className="rounded-full bg-[#00BE6E]/10 px-2 py-0.5 text-xs font-medium text-[#00BE6E]">
              {tutor.score} 分
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
            <MapPin className="h-3 w-3" />
            {tutor.school}
          </p>
          {tutor.reasons.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tutor.reasons.slice(0, 3).map((reason, i) => (
                <span
                  key={i}
                  className="rounded-full bg-gray-50 px-2 py-0.5 text-[10px] text-gray-500"
                >
                  {reason}
                </span>
              ))}
            </div>
          )}
        </div>
        <Button
          size="sm"
          variant="outline"
          className="shrink-0 border-[#00BE6E]/30 text-[#00BE6E] hover:bg-[#00BE6E]/5"
          onClick={onView}
        >
          查看
        </Button>
      </div>
    </div>
  );
}
