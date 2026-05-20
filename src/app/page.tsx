import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Shield, Users, Zap } from "lucide-react";
import { getCachedHomeData } from "@/lib/data/home";
import { TutorCard } from "@/components/tutor/tutor-card";
import { RequestCard } from "@/components/request/request-card";
import { SearchBar } from "@/components/search/search-bar";
import { Button } from "@/components/ui/button";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

export const revalidate = 60;

export default async function HomePage() {
  const { tutors, requests } = await getCachedHomeData();

  return (
    <Box className="overflow-x-hidden">
      <Box className="bg-gradient-to-b from-[#E8FFF3] to-white py-8 sm:py-16 lg:py-24">
        <Box className="page-container !py-0">
          <Box className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-boss-dark sm:text-4xl lg:text-5xl">
              找到合适的
              <span className="text-gradient">大学生学习伙伴</span>
            </h1>
            <p className="mt-3 text-sm text-gray-600 sm:mt-4 sm:text-lg">
              功课答疑、技能分享、习惯陪伴——平台客服撮合，安全有保障。
            </p>
            <p className="text-sm md:text-base font-semibold text-[#00BE6E] mt-3">
              💡 优学承诺：只要找家教，每位家长均可免费试听一节课。
            </p>
          </Box>
          <Box className="mt-4 max-w-2xl sm:mt-8">
            <Suspense fallback={<SearchBarSkeleton />}>
              <SearchBar />
            </Suspense>
          </Box>
          <Box className="mt-4 flex flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link href="/tutors" className="w-full sm:w-auto">
              <Button variant="boss" size="lg" className="w-full sm:w-auto">
                找学长学姐 <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/requests" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                发布需求
              </Button>
            </Link>
<<<<<<< HEAD
=======
            <Link href="/auth/register" className="w-full sm:w-auto">
              <Button variant="ghost" size="lg" className="w-full sm:w-auto">
                大学生入驻
              </Button>
            </Link>
>>>>>>> 296289ada39d603d5254345fc2160554d3bd67a1
          </Box>
        </Box>
      </Box>

      <Box className="page-container">
        <Box className="grid gap-3 sm:gap-6 md:grid-cols-3">
          {[
            { icon: Shield, title: "联系方式脱敏", desc: "聊天自动屏蔽手机号、微信，需审核解锁" },
            { icon: Users, title: "实名大学生", desc: "个人主页经平台审核，学校信息可验证" },
            { icon: Zap, title: "平台客服", desc: "统一由客服对接，禁止私下交易" },
          ].map(({ icon: Icon, title, desc }) => (
            <Box
              key={title}
              className="card-mobile !p-4 sm:!p-6"
            >
              <Box className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8FFF3]">
                <Icon className="h-5 w-5 text-[#00BE6E]" />
              </Box>
              <h3 className="font-semibold text-boss-dark">{title}</h3>
              <p className="mt-2 text-sm text-gray-500">{desc}</p>
            </Box>
          ))}
        </Box>
      </Box>

      <Box className="bg-boss-light py-8 sm:py-12">
        <Box className="page-container !py-0">
          <Box className="mb-4 flex items-center justify-between sm:mb-8">
            <h2 className="text-lg font-bold text-boss-dark sm:text-2xl">推荐学长学姐</h2>
            <Link href="/tutors" className="text-sm text-[#00BE6E] hover:underline flex items-center gap-1 shrink-0">
              更多 <ArrowRight className="h-4 w-4" />
            </Link>
          </Box>
          <Box className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {tutors.map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
            {tutors.length === 0 && (
              <p className="col-span-full text-center text-gray-500 py-12">暂无推荐，欢迎大学生入驻</p>
            )}
          </Box>
        </Box>
      </Box>

      <Box className="page-container">
        <Box className="mb-4 flex items-center justify-between sm:mb-8">
          <h2 className="text-lg font-bold text-boss-dark sm:text-2xl">最新需求</h2>
          <Link href="/requests" className="text-sm text-[#00BE6E] hover:underline flex items-center gap-1 shrink-0">
            更多 <ArrowRight className="h-4 w-4" />
          </Link>
        </Box>
        <Box className="grid gap-3 md:grid-cols-2 md:gap-4">
          {requests.map((req) => (
            <RequestCard key={req.id} request={req} />
          ))}
          {requests.length === 0 && (
            <p className="col-span-full text-center text-gray-500 py-12">暂无需求，欢迎发布学习需求</p>
          )}
        </Box>
      </Box>
    </Box>
  );
}
