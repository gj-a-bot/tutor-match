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
    <Box>
      <Box className="bg-gradient-to-b from-[#E8FFF3] to-white py-12 sm:py-16 lg:py-24">
        <Box className="mx-auto max-w-7xl px-4 lg:px-8">
          <Box className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-boss-dark lg:text-5xl">
              找到合适的
              <span className="text-gradient">大学生学习伙伴</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-gray-600">
              功课答疑、技能分享、习惯陪伴——像 Boss 一样直接沟通，平台审核保障安全。
            </p>
          </Box>
          <Box className="mt-6 sm:mt-8 max-w-2xl">
            <Suspense fallback={<SearchBarSkeleton />}>
              <SearchBar />
            </Suspense>
          </Box>
          <Box className="mt-6 flex flex-wrap gap-3">
            <Link href="/tutors">
              <Button variant="boss" size="lg">
                找学长学姐 <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/requests">
              <Button variant="outline" size="lg">发布需求</Button>
            </Link>
            <Link href="/auth/register">
              <Button variant="ghost" size="lg">大学生入驻</Button>
            </Link>
          </Box>
        </Box>
      </Box>

      <Box className="mx-auto max-w-7xl px-4 py-10 sm:py-12 lg:px-8">
        <Box className="grid gap-4 sm:gap-6 md:grid-cols-3">
          {[
            { icon: Shield, title: "联系方式脱敏", desc: "聊天自动屏蔽手机号、微信，需审核解锁" },
            { icon: Users, title: "实名大学生", desc: "个人主页经平台审核，学校信息可验证" },
            { icon: Zap, title: "即时沟通", desc: "在线消息实时送达，像 Boss 一样高效对接" },
          ].map(({ icon: Icon, title, desc }) => (
            <Box
              key={title}
              className="rounded-xl border bg-white p-5 sm:p-6 shadow-card"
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

      <Box className="bg-boss-light py-10 sm:py-12">
        <Box className="mx-auto max-w-7xl px-4 lg:px-8">
          <Box className="mb-6 sm:mb-8 flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-bold text-boss-dark">推荐学长学姐</h2>
            <Link href="/tutors" className="text-sm text-[#00BE6E] hover:underline flex items-center gap-1">
              查看更多 <ArrowRight className="h-4 w-4" />
            </Link>
          </Box>
          <Box className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tutors.map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
            {tutors.length === 0 && (
              <p className="col-span-full text-center text-gray-500 py-12">暂无推荐，欢迎大学生入驻</p>
            )}
          </Box>
        </Box>
      </Box>

      <Box className="mx-auto max-w-7xl px-4 py-10 sm:py-12 lg:px-8">
        <Box className="mb-6 sm:mb-8 flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold text-boss-dark">最新需求</h2>
          <Link href="/requests" className="text-sm text-[#00BE6E] hover:underline flex items-center gap-1">
            查看更多 <ArrowRight className="h-4 w-4" />
          </Link>
        </Box>
        <Box className="grid gap-4 md:grid-cols-2">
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
