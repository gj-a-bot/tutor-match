import { Star, CheckCircle } from "lucide-react";
import { TutorStatusBadge } from "@/components/tutor/tutor-status-badge";
import type { TutorProfile } from "@/types/database";

export function TutorStats({ tutor }: { tutor: TutorProfile }) {
  const completed = tutor.completed_order_count ?? tutor.order_count ?? 0;

  return (
    <div className="mt-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <TutorStatusBadge status={tutor.current_status} />
        {tutor.school_verified && (
          <span className="inline-flex items-center gap-1 text-xs text-[#00A35C]">
            <CheckCircle className="h-3.5 w-3.5" />
            学校已认证
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
        <span className="inline-flex items-center gap-1">
          <Star className="h-4 w-4 text-amber-500" />
          信誉 {tutor.reputation_score ?? 100}
        </span>
        <span>已完成 {completed} 单</span>
        <span>完成率 {tutor.completion_rate ?? 100}%</span>
        {(tutor.no_show_count ?? 0) > 0 && (
          <span className="text-amber-600">爽约 {tutor.no_show_count} 次</span>
        )}
        {tutor.avg_rating != null && (
          <span>评分 {Number(tutor.avg_rating).toFixed(1)}</span>
        )}
        <span>回复 {tutor.response_speed_label ?? "较快"}</span>
      </div>
    </div>
  );
}
