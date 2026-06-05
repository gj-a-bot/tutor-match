"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AuthGatedLink } from "@/components/auth/auth-gated-link";
import { NetworkFallback } from "@/components/common/network-fallback";
import { GuestTutorPreview } from "@/components/home/guest-preview-cards";
import { HomeTutorSlideCard } from "@/components/home/mobile/home-tutor-slide-card";
import { TutorCard } from "@/components/tutor/tutor-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useHomeTutors } from "@/hooks/use-home-tutors";
import type { TutorProfile } from "@/types/database";

function TutorsGridSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[168px] w-full rounded-xl" />
      ))}
    </div>
  );
}

function TutorsCarouselSkeleton() {
  return (
    <div className="-mx-1 flex gap-2 overflow-hidden px-1">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[140px] w-[156px] shrink-0 rounded-xl" />
      ))}
    </div>
  );
}

interface HomeTutorsLazyProps {
  enabled: boolean;
  variant: "grid" | "carousel";
  isGuest: boolean;
  /** 桌面端：是否显示「查看更多」 */
  showMoreLink?: boolean;
}

export function HomeTutorsLazy({
  enabled,
  variant,
  isGuest,
  showMoreLink = true,
}: HomeTutorsLazyProps) {
  const { tutors, loading, failed, refresh } = useHomeTutors(enabled);

  if (!enabled) return null;

  if (failed && tutors.length === 0) {
    return (
      <NetworkFallback compact onRetry={() => void refresh()} retrying={loading} />
    );
  }

  if (tutors.length === 0) {
    if (loading) {
      return variant === "grid" ? <TutorsGridSkeleton /> : <TutorsCarouselSkeleton />;
    }
    return null;
  }

  const previewTutors = tutors.slice(0, variant === "grid" ? 6 : tutors.length);

  if (variant === "carousel") {
    return (
      <div className="-mx-1 flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
        {previewTutors.map((tutor) => (
          <HomeTutorSlideCard key={tutor.id} tutor={tutor} requireAuth={isGuest} />
        ))}
      </div>
    );
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">热门大学生老师</h2>
        {showMoreLink &&
          (isGuest ? (
            <AuthGatedLink
              href="/tutors"
              className="flex items-center gap-1 text-sm text-amber-800"
            >
              查看更多 <ArrowRight className="h-4 w-4" />
            </AuthGatedLink>
          ) : (
            <Link href="/tutors" className="flex items-center gap-1 text-sm text-amber-800">
              查看更多 <ArrowRight className="h-4 w-4" />
            </Link>
          ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {previewTutors.map((tutor: TutorProfile) =>
          isGuest ? (
            <AuthGatedLink key={tutor.id} href={`/tutors/${tutor.id}`} className="relative block">
              <div className="blur-[2px] opacity-90">
                <GuestTutorPreview tutor={tutor} />
              </div>
            </AuthGatedLink>
          ) : (
            <TutorCard key={tutor.id} tutor={tutor} />
          )
        )}
      </div>
    </section>
  );
}
