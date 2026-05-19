import type { ReactNode } from "react";

/** 登录/注册页：无额外壳层，避免与根 layout 重复 padding */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
