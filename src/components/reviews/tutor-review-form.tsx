"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { StarRatingInput } from "@/components/reviews/star-rating-input";
import { REVIEW_QUICK_TAGS } from "@/lib/platform/tutor-reviews";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export interface TutorReviewFormProps {
  orderId: string;
  tutorUserId: string;
  tutorProfileId: string | null;
  tutorName: string;
  tutorSchool?: string | null;
  tutorAvatarUrl?: string | null;
  orderAmount?: number;
  completedAt?: string | null;
  onSuccess?: () => void;
  compact?: boolean;
}

export function TutorReviewForm({
  orderId,
  tutorUserId,
  tutorProfileId,
  tutorName,
  tutorSchool,
  tutorAvatarUrl,
  orderAmount,
  completedAt,
  onSuccess,
  compact = false,
}: TutorReviewFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const submit = async () => {
    if (rating < 1) {
      setError("请选择星级");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const tagLine = tags.length ? tags.map((t) => `#${t}`).join(" ") : "";
      const fullComment = [tagLine, comment.trim()].filter(Boolean).join("\n") || null;

      const res = await fetch("/api/tutor-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          tutorUserId,
          tutorProfileId,
          rating,
          comment: fullComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "提交失败");
        setLoading(false);
        return;
      }
      setDone(true);
      onSuccess?.();
      router.refresh();
    } catch {
      setError("网络错误，请稍后重试");
    }
    setLoading(false);
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-[#00BE6E]/30 bg-[#E8FFF3]/50 p-6 text-center">
        <p className="text-base font-semibold text-[#00A35C]">评价已发布，感谢反馈</p>
        <p className="mt-1 text-sm text-gray-500">您的评价将帮助其他家长选择学习伙伴</p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border bg-white",
        compact ? "p-4 shadow-sm" : "p-5 shadow-card"
      )}
    >
      {!compact && (
        <div className="mb-4 flex items-center gap-3 border-b pb-4">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[#E8FFF3]">
            {tutorAvatarUrl ? (
              <Image src={tutorAvatarUrl} alt="" fill className="object-cover" sizes="48px" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-lg font-bold text-[#00A35C]">
                {tutorName.slice(0, 1)}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-boss-dark">{tutorName}</p>
            {tutorSchool && <p className="text-xs text-gray-500">{tutorSchool}</p>}
            {(orderAmount != null || completedAt) && (
              <p className="mt-0.5 text-xs text-gray-400">
                {orderAmount != null && `订单 ¥${orderAmount.toFixed(0)}`}
                {completedAt &&
                  ` · ${new Date(completedAt).toLocaleDateString("zh-CN")} 完成`}
              </p>
            )}
          </div>
        </div>
      )}

      <p className="mb-3 text-center text-sm font-medium text-gray-700">
        课程已结束，为 TA 打个分吧
      </p>

      <StarRatingInput value={rating} onChange={setRating} disabled={loading} />

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {REVIEW_QUICK_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            disabled={loading}
            onClick={() => toggleTag(tag)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              tags.includes(tag)
                ? "border-[#00BE6E] bg-[#E8FFF3] text-[#00A35C]"
                : "border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300"
            )}
          >
            {tag}
          </button>
        ))}
      </div>

      <Textarea
        className="mt-4 min-h-[88px] resize-none rounded-xl border-gray-200 bg-[#f7f7f7] text-sm"
        placeholder="说说上课体验吧（选填）"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        disabled={loading}
        maxLength={500}
      />

      {error && <p className="mt-2 text-center text-sm text-destructive">{error}</p>}

      <Button
        variant="boss"
        className="mt-4 h-11 w-full rounded-xl text-base"
        disabled={loading}
        onClick={submit}
      >
        {loading ? "提交中…" : "发布评价"}
      </Button>
    </div>
  );
}
