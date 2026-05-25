"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { ChatListSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";
import dynamic from "next/dynamic";

const UserSupportDesk = dynamic(
  () =>
    import("@/components/support/user-support-desk").then((m) => ({
      default: m.UserSupportDesk,
    })),
  {
    ssr: false,
    loading: () => (
      <Box className="flex h-dvh flex-col bg-white">
        <ChatListSkeleton />
      </Box>
    ),
  }
);

export function MessagesPageClient() {
  const router = useRouter();
  const { user, profile, authLoading } = useUser();

  useEffect(() => {
    if (!authLoading && profile?.role === "admin") {
      router.replace("/admin/support");
    }
  }, [authLoading, profile?.role, router]);

  if (authLoading) {
    return (
      <Box className="flex h-dvh flex-col bg-white">
        <ChatListSkeleton />
      </Box>
    );
  }

  if (!user) {
    return (
      <Box className="flex h-dvh items-center justify-center text-gray-500">
        请先登录
      </Box>
    );
  }

  if (profile?.role === "admin") {
    return (
      <Box className="flex h-dvh items-center justify-center text-gray-500">
        正在进入客服工作台…
      </Box>
    );
  }

  return <UserSupportDesk />;
}
