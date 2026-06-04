"use client";

import { useUser } from "@/hooks/use-user";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useHomeTutors } from "@/hooks/use-home-tutors";
import { HomeRoleEntries } from "@/components/home/home-role-entries";
import { HomeRequestsLazy } from "@/components/home/home-requests-lazy";
import { HomeTutorsLazy } from "@/components/home/home-tutors-lazy";
import { MobileHomePage } from "@/components/home/mobile/mobile-home-page";
import { SearchBar } from "@/components/search/search-bar";

function DesktopHomeContent() {
  const { user, profile, authLoading } = useUser();
  const role = profile?.role ?? null;
  const isGuest = !user && !authLoading;
  const isParent = role === "parent" || role === "admin";
  const isTutor = role === "tutor";

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 animate-in fade-in duration-300">
      <div className="rounded-2xl bg-gradient-to-br from-[#FFE082] via-[#FFD54F] to-[#FFCA28] p-8 shadow-md">
        <h1 className="text-3xl font-black text-[#1a1a1a]">找大学生家教，平台客服全程保障</h1>
        <p className="mt-2 text-gray-700">大学生一对一 · 审核认证 · 更省心</p>
        <div className="mt-6 max-w-xl">
          <SearchBar placeholder="搜索科目 / 年级 / 城区" />
        </div>
      </div>

      {user && role && <HomeRoleEntries role={role} />}

      {(isGuest || isParent) && (
        <HomeTutorsLazy enabled variant="grid" isGuest={isGuest} />
      )}

      {isTutor && (
        <section>
          <h2 className="mb-3 text-lg font-bold">最新需求</h2>
          <HomeRequestsLazy enabled />
        </section>
      )}
    </div>
  );
}

export function HomePageView() {
  const isMobile = useIsMobile(true);
  const { registeredTutorCount } = useHomeTutors(true);

  if (isMobile) {
    return <MobileHomePage registeredTutorCount={registeredTutorCount} />;
  }

  return <DesktopHomeContent />;
}
