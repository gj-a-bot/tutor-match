import { Star, CheckCircle } from "lucide-react";
import type { TutorProfile } from "@/types/database";

export function TutorStats({ tutor }: { tutor: TutorProfile }) {
  return (
    <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
      <span className="inline-flex items-center gap-1">
        <Star className="h-4 w-4 text-amber-500" />
        信誉 {tutor.reputation_score ?? 100}
      </span>
      <span>接单 {tutor.order_count ?? 0} 次</span>
      <span>完成率 {tutor.completion_rate ?? 100}%</span>
      {tutor.school_verified && (
        <span className="inline-flex items-center gap-1 text-[#00A35C]">
          <CheckCircle className="h-4 w-4" />
          学校已认证
        </span>
      )}
    </div>
  );
}
