"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

function isAuthPath(pathname: string | null) {
  return pathname?.startsWith("/auth/") ?? false;
}

/** 登录/注册页使用轻量壳层，避免导航栏与首页逻辑干扰 */
export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const authPage = isAuthPath(pathname);

  if (authPage) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-14 sm:pt-16">{children}</main>
      <Footer />
    </>
  );
}
