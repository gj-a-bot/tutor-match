"use client";

import Link from "next/link";
import { useUser } from "@/hooks/use-user";
import { useLoginRequired } from "@/components/auth/login-required-dialog";
import { cn } from "@/lib/utils";

interface AuthGatedLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

/** 未登录点击时弹出登录框，不跳转业务页 */
export function AuthGatedLink({ href, children, className, onClick }: AuthGatedLinkProps) {
  const { user, authLoading } = useUser();
  const { openLogin } = useLoginRequired();

  if (authLoading) {
    return <div className={cn(className, "opacity-60")}>{children}</div>;
  }

  if (!user) {
    return (
      <button
        type="button"
        className={cn("text-left w-full", className)}
        onClick={() => {
          onClick?.();
          openLogin(href);
        }}
      >
        {children}
      </button>
    );
  }

  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
