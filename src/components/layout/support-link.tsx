"use client";

import Link from "next/link";
import { useUser } from "@/hooks/use-user";
import {
  getSupportLoginRedirect,
  SUPPORT_MESSAGES_PATH,
} from "@/lib/chat/support";

export function SupportLink({ className }: { className?: string }) {
  const { user } = useUser();
  const href = user ? SUPPORT_MESSAGES_PATH : getSupportLoginRedirect();

  return (
    <Link href={href} className={className}>
      联系客服
    </Link>
  );
}
