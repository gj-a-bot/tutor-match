import { HomePageClient } from "@/components/home/home-page-client";

/** 首页不做 SSR 数据拉取，首屏静态壳 + 客户端异步加载 API 数据 */
export default function HomePage() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#f5f5f5]">
      <div className="page-container !py-0 md:!py-6">
        <HomePageClient />
      </div>
    </div>
  );
}
