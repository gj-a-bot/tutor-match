import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/site-shell";
import { LoginRequiredProvider } from "@/components/auth/login-required-dialog";

/** 前台页面壳层（导航/底栏），与根 layout 分离以降低 HMR 对 layout chunk 的影响 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <LoginRequiredProvider>
      <SiteShell>{children}</SiteShell>
    </LoginRequiredProvider>
  );
}
