"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useUser } from "@/hooks/use-user";
import { HomeRoleEntries } from "@/components/home/home-role-entries";
import { MobileHomePage } from "@/components/home/mobile/mobile-home-page";
import { AuthGatedLink } from "@/components/auth/auth-gated-link";
import { TutorCard } from "@/components/tutor/tutor-card";
import { RequestCard } from "@/components/request/request-card";
import { GuestTutorPreview, GuestRequestPreview } from "@/components/home/guest-preview-cards";
import { SearchBar } from "@/components/search/search-bar";
import type { ParentRequest, TutorProfile } from "@/types/database";
import type { UserRole } from "@/types/database";

interface HomePageViewProps {
  tutors: TutorProfile[];
  requests: ParentRequest[];
  registeredTutorCount: number;
  initialRole: UserRole | null;
}

/** 桌面端首页（移动端见 MobileHomePage） */
function DesktopHomeContent({
  tutors,
  requests,
  initialRole,
}: Omit<HomePageViewProps, "registeredTutorCount">) {
  const { user, profile, authLoading } = useUser();
  const role = profile?.role ?? initialRole;
  const isGuest = !user && !authLoading;
  const isParent = role === "parent" || role === "admin";
  const isTutor = role === "tutor";
  const previewTutors = tutors.slice(0, 6);
  const previewRequests = requests.slice(0, 4);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-[#FFE082] via-[#FFD54F] to-[#FFCA28] p-8 shadow-md">
        <h1 className="text-3xl font-black text-[#1a1a1a]">找大学生家教，平台客服全程保障</h1>
        <p className="mt-2 text-gray-700">大学生一对一 · 审核认证 · 更省心</p>
        <div className="mt-6 max-w-xl">
          <SearchBar placeholder="搜索科目 / 年级 / 城区" />
        </div>
      </div>

      {user && role && <HomeRoleEntries role={role} />}

      {(isGuest || isParent) && previewTutors.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">热门大学生老师</h2>
            {isGuest ? (
              <AuthGatedLink href="/tutors" className="text-sm text-amber-800 flex items-center gap-1">
                查看更多 <ArrowRight className="h-4 w-4" />
              </AuthGatedLink>
            ) : (
              <Link href="/tutors" className="text-sm text-amber-800 flex items-center gap-1">
                查看更多 <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {previewTutors.map((tutor) =>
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
      )}

      {(isGuest || isTutor) && previewRequests.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">最新需求</h2>
            {isGuest ? (
              <AuthGatedLink href="/requests" className="text-sm text-amber-800 flex items-center gap-1">
                查看更多 <ArrowRight className="h-4 w-4" />
              </AuthGatedLink>
            ) : (
              <Link href="/requests" className="text-sm text-amber-800 flex items-center gap-1">
                查看更多 <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {previewRequests.map((req) =>
              isGuest ? (
                <AuthGatedLink key={req.id} href={`/requests/${req.id}`} className="relative block">
                  <div className="blur-[2px] opacity-90">
                    <GuestRequestPreview request={req} />
                  </div>
                </AuthGatedLink>
              ) : (
                <RequestCard key={req.id} request={req} showTutorIncome />
              )
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export function HomePageView(props: HomePageViewProps) {
  return (
    <>
      <MobileHomePage {...props} />
      <div className="hidden md:block">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <DesktopHomeContent
            tutors={props.tutors}
            requests={props.requests}
            initialRole={props.initialRole}
          />
        </motion.div>
      </div>
    </>
  );
}
