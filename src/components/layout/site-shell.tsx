"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { isAuthPath, isImmersivePath, showMobileTabBar } from "@/lib/layout/mobile-shell";

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const authPage = isAuthPath(pathname);
  const immersive = isImmersivePath(pathname);
  const tabBar = showMobileTabBar(pathname);
  const mobileHome = pathname === "/" && !immersive;

  if (authPage) {
    return <main className="min-h-dvh overflow-x-hidden">{children}</main>;
  }

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <Navbar immersive={immersive} />
      <main
        className={cn(
          "min-h-dvh",
          immersive
            ? "fixed inset-0 z-0 flex flex-col pt-0"
            : cn(
                mobileHome ? "pt-0 md:pt-16" : "pt-12 md:pt-16",
                tabBar && "pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0"
              )
        )}
      >
        {children}
      </main>
      {!immersive && (
        <Footer className={cn(tabBar && "hidden md:block")} />
      )}
      {tabBar && <MobileTabBar />}
    </div>
  );
}
