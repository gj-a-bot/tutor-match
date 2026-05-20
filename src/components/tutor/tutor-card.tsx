import { memo } from "react";
import Link from "next/link";
import { MapPin, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { OptimizedAvatar } from "@/components/common/optimized-avatar";
import { TEACHING_MODE_LABELS } from "@/lib/constants";
import type { TutorProfile } from "@/types/database";

interface TutorCardProps {
  tutor: TutorProfile;
}

function TutorCardComponent({ tutor }: TutorCardProps) {
  const region = tutor.regions?.[0] || "全省/线上";

  return (
    <Link href={`/tutors/${tutor.id}`} className="block w-full max-w-full group">
      <Card className="w-full max-w-full overflow-hidden transition-shadow duration-200 hover:shadow-card-hover hover:border-[#00BE6E]/30 contain-content active:scale-[0.99]">
        <CardContent className="p-4 sm:p-5">
          <div className="flex gap-4">
            <OptimizedAvatar
              src={tutor.avatar_url}
              alt={tutor.name}
              fallback={tutor.name}
              size={56}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-boss-dark group-hover:text-[#00BE6E] transition-colors truncate">
                  {tutor.name}
                </h3>
                <span className="text-lg font-bold text-[#00BE6E] shrink-0">
                  ¥{tutor.hourly_rate}
                  <span className="text-xs font-normal text-gray-400">/时</span>
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tutor.school}</span>
                {tutor.major && <span className="text-gray-400 hidden sm:inline"> · {tutor.major}</span>}
              </div>
              <div className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{region}</span>
                <span className="text-gray-300">|</span>
                <span>{TEACHING_MODE_LABELS[tutor.teaching_mode]}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {tutor.subjects.slice(0, 4).map((s) => (
              <Badge key={s} variant="green" className="text-xs">
                {s}
              </Badge>
            ))}
            {tutor.subjects.length > 4 && (
              <Badge variant="gray" className="text-xs">+{tutor.subjects.length - 4}</Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export const TutorCard = memo(TutorCardComponent);
