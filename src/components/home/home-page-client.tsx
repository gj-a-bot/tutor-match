"use client";

import { HomePageView } from "@/components/home/home-page-view";

/** 首页客户端入口：不阻塞 SSR，静态壳先渲染，数据异步加载 */
export function HomePageClient() {
  return <HomePageView />;
}
