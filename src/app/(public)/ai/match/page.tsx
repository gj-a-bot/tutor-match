"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Target, MapPin, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SUBJECT_GROUPS } from "@/lib/constants/subjects";
import { AiVipBlocked } from "@/components/ai/ai-vip-blocked";
import { useUser } from "@/hooks/use-user";
import { getAiAccessDeniedReason } from "@/lib/ai/access";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AiMatchRecommendation, MatchRecommendationTutor } from "@/types/ai";
import type { ParentRequest } from "@/types/database";

export default function AiMatchPage() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading } = useUser();
  const accessDenied = getAiAccessDeniedReason(user, profile);
  const [subject, setSubject] = useState("");
  const [requestId, setRequestId] = useState("");
  const [childDescription, setChildDescription] = useState("");
  const [requests, setRequests] = useState<ParentRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiMatchRecommendation | null>(null);
  const [matchSummary, setMatchSummary] = useState("");
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<AiMatchRecommendation[]>([]);

  const loadMeta = useCallback(async (s?: string) => {
    try {
      const qs = s ? `?subject=${encodeURIComponent(s)}` : "";
      const res = await fetch(`/api/ai/match/recommend${qs}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.recommendations ?? []);
        setRequests(data.requests ?? []);
      }
    } catch {
      // 忽略
    }
  }, []);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    if (subject) void loadMeta(subject);
  }, [subject, loadMeta]);

  useEffect(() => {
    if (!requestId) return;
    const req = requests.find((r) => r.id === requestId);
    if (!req) return;
    setSubject(req.subject);
    const parts = [
      `${req.grade} · ${req.subject}`,
      req.description?.trim(),
    ].filter(Boolean);
    setChildDescription(parts.join("\n"));
  }, [requestId, requests]);

  const handleMatch = async () => {
    if (!subject) return;
    if (!childDescription.trim() && !requestId) {
      setMessage("请描述孩子情况，或选择一条已发布的需求");
      return;
    }
    setLoading(true);
    setMessage("");
    setResult(null);
    setMatchSummary("");
    try {
      const res = await fetch("/api/ai/match/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          requestId: requestId || undefined,
          childDescription: childDescription.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? "匹配失败");
        return;
      }
      setResult(data.recommendation);
      setMatchSummary(data.matchSummary ?? "");
      if (!data.recommendation) {
        setMessage(data.message ?? "暂未找到匹配的学长");
      } else {
        void loadMeta(subject);
      }
    } catch {
      setMessage("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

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
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-gray-900">小优 · 智能匹配</h1>
          <p className="text-xs text-gray-400">
            根据您描述的孩子情况，推荐最合适的学长
          </p>
        </div>
      </div>

      <div className="mx-4 mb-4 rounded-xl border border-[#00BE6E]/20 bg-[#00BE6E]/5 p-3">
        <div className="flex items-start gap-2">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#00BE6E]" />
          <p className="text-xs leading-relaxed text-gray-600">
            小优会结合您的文字描述、已发布需求与小优对话中的能力画像，从学科、年级、薄弱点、地区与预算等维度为您筛选学长。
          </p>
        </div>
      </div>

      {requests.length > 0 && (
        <div className="px-4 mb-4">
          <p className="mb-2 text-sm font-medium text-gray-700">关联需求（可选）</p>
          <select
            value={requestId}
            onChange={(e) => setRequestId(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800"
          >
            <option value="">不关联，手动描述</option>
            {requests.map((r) => (
              <option key={r.id} value={r.id}>
                {r.grade} · {r.subject} — {r.description?.slice(0, 24) ?? "无说明"}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="px-4 mb-4">
        <p className="mb-2 text-sm font-medium text-gray-700">
          描述孩子情况 <span className="text-red-500">*</span>
        </p>
        <textarea
          value={childDescription}
          onChange={(e) => setChildDescription(e.target.value)}
          placeholder="例如：孩子小学三年级，数学基础弱，计算粗心，希望找有耐心、擅长引导的学长，周末上午可上课…"
          rows={4}
          className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-[#00BE6E] focus:outline-none focus:ring-1 focus:ring-[#00BE6E]/30"
        />
        {!requests.length && (
          <p className="mt-1.5 text-xs text-gray-400">
            也可先
            <button
              type="button"
              className="mx-0.5 text-[#00A35C] underline"
              onClick={() => router.push("/requests/new")}
            >
              发布需求
            </button>
            后在此一键匹配
          </p>
        )}
      </div>

      <div className="px-4 mb-4">
        <p className="mb-2 text-sm font-medium text-gray-700">辅导学科</p>
        <div className="flex flex-wrap gap-2">
          {SUBJECT_GROUPS.flatMap((g) => g.items).map((s) => (
            <button
              key={s}
              type="button"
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
          {loading ? "小优匹配中…" : "让小优帮我匹配"}
        </Button>
      </div>

      {message && (
        <div className="mx-4 mb-4 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-700">
          {message}
        </div>
      )}

      {matchSummary && result && (
        <div className="mx-4 mb-4 rounded-xl border border-[#00BE6E]/20 bg-white p-3.5">
          <p className="text-xs font-medium text-[#00A35C]">小优匹配思路</p>
          <p className="mt-1 text-sm text-gray-700">{matchSummary}</p>
        </div>
      )}

      {result && (
        <div className="px-4 mb-6">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">
            推荐学长（{result.match_count} 位）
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

      {history.length > 0 && !result && (
        <div className="px-4">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">历史推荐</h2>
          <div className="space-y-2">
            {history.map((rec) => (
              <button
                key={rec.id}
                type="button"
                className="w-full rounded-xl border border-gray-100 bg-white p-3.5 text-left"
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
              </button>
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
            <h3 className="text-sm font-semibold text-gray-800">{tutor.name}</h3>
            <span className="rounded-full bg-[#00BE6E]/10 px-2 py-0.5 text-xs font-medium text-[#00BE6E]">
              匹配 {tutor.score} 分
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
            <MapPin className="h-3 w-3" />
            {tutor.school}
          </p>
          {tutor.reasons.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tutor.reasons.slice(0, 4).map((reason, i) => (
                <span
                  key={i}
                  className="rounded-full bg-gray-50 px-2 py-0.5 text-[10px] text-gray-600"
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
