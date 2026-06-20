import { memo } from "react";
import Link from "next/link";
import { MapPin, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { OptimizedAvatar } from "@/components/common/optimized-avatar";
import { TutorCardContact } from "@/components/tutor/tutor-card-contact";
import { TutorStatusBadge } from "@/components/tutor/tutor-status-badge";
import { TutorHourlyRate } from "@/components/tutor/tutor-hourly-rate";
import { isContactDisabledForTutor } from "@/lib/platform/tutor-status";
import { TEACHING_MODE_LABELS } from "@/lib/constants";
import type { TutorProfile } from "@/types/database";

interface TutorCardProps {
  tutor: TutorProfile;
  showContact?: boolean;
  isVip?: boolean;
  contactQuota?: number;
  replacementContactBonus?: number;
  proactiveContactFrozen?: boolean;
  lockedContactTutorId?: string | null;
}

function TutorCardComponent({
  tutor,
  showContact = false,
  isVip = false,
  contactQuota = 1,
  replacementContactBonus = 0,
  proactiveContactFrozen = false,
  lockedContactTutorId = null,
}: TutorCardProps) {
  const region = tutor.regions?.[0] || "全省/线上";
  const completed = tutor.completed_order_count ?? tutor.order_count ?? 0;
  const contactDisabled = isContactDisabledForTutor(tutor);

  return (
    <Card className="w-full max-w-full overflow-hidden transition-shadow duration-200 hover:shadow-card-hover hover:border-[#00BE6E]/30 contain-content">
      <CardContent className="p-4">
        <Link href={`/tutors/${tutor.id}`} className="block group active:opacity-95">
          <div className="flex gap-3">
            <OptimizedAvatar
              src={tutor.avatar_url}
              alt={tutor.name}
              fallback={tutor.name}
              size={52}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="truncate text-base font-semibold text-boss-dark group-hover:text-[#00BE6E]">
                  {tutor.name}
                </h3>
                <span className="shrink-0 text-right leading-tight">
                  <TutorHourlyRate rate={tutor.hourly_rate} size="sm" />
                </span>
              </div>
              <div className="mt-1.5 flex items-start gap-1 text-sm font-medium text-gray-700">
                <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00BE6E]" />
                <span className="line-clamp-2 leading-snug">
                  {tutor.school}
                  {tutor.major ? (
                    <span className="block text-xs font-normal text-gray-500 sm:inline sm:ml-1">
                      {tutor.major}
                    </span>
                  ) : null}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-gray-400">
                <MapPin className="h-3 w-3 shrink-0" />
                <span>{region}</span>
                <span className="text-gray-300">·</span>
                <span>{TEACHING_MODE_LABELS[tutor.teaching_mode]}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <TutorStatusBadge status={tutor.current_status} />
                <span className="text-xs text-gray-500">已完成 {completed} 单</span>
                {tutor.school_verified && (
                  <span className="text-xs text-[#00A35C]">学校认证</span>
                )}
                {tutor.response_speed_label && (
                  <span className="text-xs text-gray-400">回复{tutor.response_speed_label}</span>
                )}
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tutor.subjects.slice(0, 5).map((s) => (
              <Badge key={s} variant="green" className="text-[11px] px-2 py-0">
                {s}
              </Badge>
            ))}
            {tutor.subjects.length > 5 && (
              <Badge variant="gray" className="text-[11px]">
                +{tutor.subjects.length - 5}
              </Badge>
            )}
          </div>
        </Link>
        {showContact && (
          <TutorCardContact
            tutorUserId={tutor.user_id}
            tutorName={tutor.name}
            isVip={isVip}
            contactQuota={contactQuota}
            replacementContactBonus={replacementContactBonus}
            proactiveContactFrozen={proactiveContactFrozen}
            lockedContactTutorId={lockedContactTutorId}
            disabled={contactDisabled}
            disabledReason={
              tutor.current_status === "busy"
                ? "当前忙碌，暂无法联系"
                : undefined
            }
          />
        )}
      </CardContent>
    </Card>
  );
}

export const TutorCard = memo(TutorCardComponent);
