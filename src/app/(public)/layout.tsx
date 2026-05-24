import type { ReactNode } from "react";
import { SiteShell } from "@/components/layout/site-shell";
import { LoginRequiredProvider } from "@/components/auth/login-required-dialog";
import { UnreadMessagesBoundary } from "@/components/providers/unread-messages-boundary";

/** 前台页面壳层（导航/底栏/未读），与根 layout 分离以降低 layout chunk */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <UnreadMessagesBoundary>
      <LoginRequiredProvider>
        <SiteShell>{children}</SiteShell>
      </LoginRequiredProvider>
    </UnreadMessagesBoundary>
  );
}
