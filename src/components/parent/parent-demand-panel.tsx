import Link from "next/link";
import { Crown, FilePlus, Sparkles, Users } from "lucide-react";
import { TutorCard } from "@/components/tutor/tutor-card";
import { Button } from "@/components/ui/button";
import { ParentDemandRowActions } from "@/components/parent/parent-demand-row-actions";
import type { InterestedTutorRow, ParentExposureStats } from "@/lib/platform/request-views";

const 来源标签: Record<string, string> = {
  viewed: "看过",
  interested: "感兴趣",
  applied: "已投递",
  recommended: "客服推荐",
};

type Props = {
  tutors: InterestedTutorRow[];
  stats: ParentExposureStats;
  isVip: boolean;
  contactQuota?: number;
  replacementContactBonus?: number;
  proactiveContactFrozen?: boolean;
  lockedContactTutorId?: string | null;
};

export function ParentDemandPanel({
  tutors,
  stats,
  isVip,
  contactQuota = 1,
  replacementContactBonus = 0,
  proactiveContactFrozen = false,
  lockedContactTutorId = null,
}: Props) {
  const 有进行中需求 = stats.activeRequestCount > 0;

  if (!有进行中需求) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/80 p-8 text-center">
        <Users className="mx-auto h-10 w-10 text-gray-300" />
        <p className="mt-4 font-semibold text-boss-dark">还没有进行中的需求</p>
        <p className="mt-2 text-sm text-gray-500">先发一条，学生投递后会出现在这里</p>
        <Link href="/requests/new" className="mt-6 inline-block">
          <Button variant="boss">
            <FilePlus className="mr-2 h-4 w-4" />
            发布需求
          </Button>
        </Link>
      </div>
    );
  }

  if (!tutors.length) {
    return (
      <div className="space-y-4">
        <DemandExposure stats={stats} isVip={isVip} />
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/80 p-8 text-center">
          <Users className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-4 font-semibold text-boss-dark">暂时还没有人投递</p>
          <p className="mt-2 text-sm text-gray-500">可以把时薪写清楚一点，或开通 VIP 提高曝光</p>
          {!isVip && (
            <Link href="/membership" className="mt-6 inline-block">
              <Button variant="outline" className="border-amber-200 text-amber-800">
                <Crown className="mr-2 h-4 w-4" />
                了解 VIP
              </Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <DemandExposure stats={stats} isVip={isVip} />
      <div>
        <h2 className="text-base font-semibold text-boss-dark">对你感兴趣的学生</h2>
        <p className="mt-1 text-xs text-gray-500">
          投递的在这里处理简历；主动联系额度用完后只能等投递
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
                  {来源标签[s] ?? s}
                </span>
              ))}
            </div>
            <TutorCard tutor={row.tutorProfile} showContact={false} isVip={isVip} />
            <ParentDemandRowActions
              row={row}
              isVip={isVip}
              contactQuota={contactQuota}
              replacementContactBonus={replacementContactBonus}
              proactiveContactFrozen={proactiveContactFrozen}
              lockedContactTutorId={lockedContactTutorId}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function DemandExposure({
  stats,
  isVip,
}: {
  stats: ParentExposureStats;
  isVip: boolean;
}) {
  if (!stats.viewCount && !stats.interestedCount && !stats.appliedCount) return null;

  return (
    <div className="rounded-xl border border-[#00BE6E]/20 bg-[#F6FFFB] px-4 py-3 text-sm">
      <p className="flex items-center gap-1.5 font-medium text-boss-dark">
        <Sparkles className="h-4 w-4 text-[#00BE6E]" />
        曝光
      </p>
      <p className="mt-1 text-gray-600">
        {stats.viewCount > 0 && `${stats.viewCount} 人看过`}
        {stats.interestedCount > 0 &&
          `${stats.viewCount ? "，" : ""}${stats.interestedCount} 人感兴趣`}
        {stats.appliedCount > 0 &&
          `${stats.viewCount || stats.interestedCount ? "，" : ""}${stats.appliedCount} 人已投递`}
      </p>
      {!isVip && (
        <p className="mt-2 text-xs text-amber-700">
          VIP 可主动联系更多学生。
          <Link href="/membership" className="ml-1 font-medium underline">
            去看看
          </Link>
        </p>
      )}
    </div>
  );
}
