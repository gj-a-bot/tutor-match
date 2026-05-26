import Link from "next/link";
import { Crown, FilePlus, Sparkles, Users } from "lucide-react";
import { TutorCard } from "@/components/tutor/tutor-card";
import { InterestedTutorCardActions } from "@/components/parent/interested-tutor-card-actions";
import { Button } from "@/components/ui/button";
import type { InterestedTutorRow, ParentExposureStats } from "@/lib/platform/request-views";

const SOURCE_LABELS: Record<string, string> = {
  viewed: "浏览过",
  interested: "感兴趣",
  applied: "已投递",
  recommended: "客服推荐",
};

interface InterestedTutorsPanelProps {
  tutors: InterestedTutorRow[];
  stats: ParentExposureStats;
  isVip: boolean;
  contactQuota?: number;
  lockedContactTutorId?: string | null;
}

export function InterestedTutorsPanel({
  tutors,
  stats,
  isVip,
  contactQuota = 1,
  lockedContactTutorId = null,
}: InterestedTutorsPanelProps) {
  const hasActiveRequest = stats.activeRequestCount > 0;
  const hasTutors = tutors.length > 0;

  if (!hasActiveRequest) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/80 p-8 text-center">
        <Users className="mx-auto h-10 w-10 text-gray-300" />
        <p className="mt-4 font-semibold text-boss-dark">暂时无人感兴趣</p>
        <p className="mt-2 text-sm text-gray-500">
          当前没有进行中的学习需求。发布新需求后，对您感兴趣的大学生将出现在这里。
        </p>
        <Link href="/requests/new" className="mt-6 inline-block">
          <Button variant="boss">
            <FilePlus className="mr-2 h-4 w-4" />
            发布学习需求
          </Button>
        </Link>
      </div>
    );
  }

  if (!hasTutors) {
    return (
      <div className="space-y-4">
        <ExposureBanner stats={stats} isVip={isVip} />
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/80 p-8 text-center">
          <Users className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-4 font-semibold text-boss-dark">暂时无人感兴趣</p>
          <ul className="mt-3 space-y-1 text-sm text-gray-500">
            <li>· 优化需求描述，突出学生情况与辅导目标</li>
            <li>· 适当提高时薪预算，提升吸引力</li>
            <li>· 开通会员可提高曝光，主动联系更多大学生</li>
          </ul>
          {!isVip && (
            <Link href="/membership" className="mt-6 inline-block">
              <Button variant="outline" className="border-amber-200 text-amber-800">
                <Crown className="mr-2 h-4 w-4" />
                了解 VIP 会员
              </Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ExposureBanner stats={stats} isVip={isVip} />
      <div>
        <h2 className="text-base font-semibold text-boss-dark">对你感兴趣的人</h2>
        <p className="mt-1 text-xs text-gray-500">
          学生可继续向您投递简历；普通家长额度用完后请在此处理投递，无法再主动联系其他学生
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tutors.map((row) => (
          <div key={row.tutorUserId} className="space-y-2">
            <div className="flex flex-wrap gap-1 px-0.5">
              {row.sources.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-[#E8FFF3] px-2 py-0.5 text-[10px] font-medium text-[#00A35C]"
                >
                  {SOURCE_LABELS[s] ?? s}
                </span>
              ))}
            </div>
            <TutorCard tutor={row.tutorProfile} showContact={false} isVip={isVip} />
            <InterestedTutorCardActions
              row={row}
              isVip={isVip}
              contactQuota={contactQuota}
              lockedContactTutorId={lockedContactTutorId}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function ExposureBanner({ stats, isVip }: { stats: ParentExposureStats; isVip: boolean }) {
  if (stats.viewCount === 0 && stats.interestedCount === 0 && stats.appliedCount === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-[#00BE6E]/20 bg-[#F6FFFB] px-4 py-3 text-sm">
      <p className="flex items-center gap-1.5 font-medium text-boss-dark">
        <Sparkles className="h-4 w-4 text-[#00BE6E]" />
        提升曝光
      </p>
      <p className="mt-1 text-gray-600">
        {stats.viewCount > 0 && (
          <span>已有 {stats.viewCount} 位大学生查看你的需求</span>
        )}
        {stats.interestedCount > 0 && (
          <span>
            {stats.viewCount > 0 ? "，" : ""}
            {stats.interestedCount} 位标记感兴趣
          </span>
        )}
        {stats.appliedCount > 0 && (
          <span>
            {(stats.viewCount > 0 || stats.interestedCount > 0) ? "，" : ""}
            {stats.appliedCount} 位已投递
          </span>
        )}
      </p>
      {!isVip && (
        <p className="mt-2 text-xs text-amber-700">
          开通会员可主动联系更多大学生，由平台客服安全撮合。
          <Link href="/membership" className="ml-1 font-medium underline">
            了解 VIP
          </Link>
        </p>
      )}
    </div>
  );
}
