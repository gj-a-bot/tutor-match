import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Shield, Users, Zap } from "lucide-react";
import { getCachedHomeData } from "@/lib/data/home";
import { TutorCard } from "@/components/tutor/tutor-card";
import { RequestCard } from "@/components/request/request-card";
import { SearchBar } from "@/components/search/search-bar";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import { HomeRoleEntries } from "@/components/home/home-role-entries";
import { MobileHomeBrief } from "@/components/home/mobile-home-brief";

export const revalidate = 60;

export default async function HomePage() {
  const { tutors, requests } = await getCachedHomeData();

  return (
    <div className="overflow-x-hidden">
      <div className="bg-gradient-to-b from-[#E8FFF3] to-white py-6 sm:py-16 lg:py-24">
        <div className="page-container !py-0">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-boss-dark sm:text-4xl lg:text-5xl">
              找到合适的
              <span className="text-gradient">大学生学习伙伴</span>
            </h1>
            <p className="mt-3 text-sm text-gray-600 sm:mt-4 sm:text-lg">
              功课答疑、技能分享、习惯陪伴——平台客服撮合，安全有保障。
            </p>
            <p className="text-sm md:text-base font-semibold text-[#00BE6E] mt-3 hidden sm:block">
              💡 优学承诺：只要找家教，每位家长均可免费试听一节课。
            </p>
          </div>
          <div className="mt-4 max-w-2xl sm:mt-8">
            <Suspense fallback={<SearchBarSkeleton />}>
              <SearchBar />
            </Suspense>
          </div>
          <Suspense fallback={<div className="mt-4 h-12 animate-pulse rounded-xl bg-white/60 md:hidden" />}>
            <MobileHomeBrief />
          </Suspense>
          <div className="hidden md:block">
            <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-2xl bg-white/60" />}>
              <HomeRoleEntries />
            </Suspense>
          </div>
        </div>
      </div>

      <div className="page-container hidden md:block">
<<<<<<< HEAD
        <div className="grid gap-3 sm:gap-6 md:grid-cols-3">
=======
        <div className="grid gap-6 md:grid-cols-3">
>>>>>>> 4ffc4c5a86e64887a9e3869c4bafe6b4e1fb1140
          {[
            { icon: Shield, title: "联系方式脱敏", desc: "聊天自动屏蔽手机号、微信，需审核解锁" },
            { icon: Users, title: "实名大学生", desc: "个人主页经平台审核，学校信息可验证" },
            { icon: Zap, title: "平台客服", desc: "统一由客服对接，禁止私下交易" },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card-mobile !p-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8FFF3]">
                <Icon className="h-5 w-5 text-[#00BE6E]" />
              </div>
              <h3 className="font-semibold text-boss-dark">{title}</h3>
              <p className="mt-2 text-sm text-gray-500">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-boss-light py-8 sm:py-12 hidden md:block">
        <div className="page-container !py-0">
          <div className="mb-4 flex items-center justify-between sm:mb-8">
            <h2 className="text-lg font-bold text-boss-dark sm:text-2xl">推荐学长学姐</h2>
            <Link
              href="/parent"
              className="text-sm text-[#00BE6E] hover:underline flex items-center gap-1 shrink-0"
            >
              更多 <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {tutors.map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
            {tutors.length === 0 && (
              <p className="col-span-full text-center text-gray-500 py-12">
                暂无推荐，欢迎大学生完善简历
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="page-container hidden md:block">
        <div className="mb-4 flex items-center justify-between sm:mb-8">
          <h2 className="text-lg font-bold text-boss-dark sm:text-2xl">最新需求</h2>
          <Link
            href="/requests"
            className="text-sm text-[#00BE6E] hover:underline flex items-center gap-1 shrink-0"
          >
            更多 <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          {requests.map((req) => (
            <RequestCard key={req.id} request={req} />
          ))}
          {requests.length === 0 && (
            <p className="col-span-full text-center text-gray-500 py-12">
              暂无需求，欢迎发布学习需求
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
