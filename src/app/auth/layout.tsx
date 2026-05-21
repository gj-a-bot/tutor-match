import type { ReactNode } from "react";

/** 登录/注册：无 SiteShell，仅根 ProviderShell */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <main className="min-h-dvh overflow-x-hidden">{children}</main>;
}
