"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { UserSupportDesk } from "@/components/support/user-support-desk";
import { ChatListSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

function MessagesRouter() {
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

  if (profile?.role === "admin") {
    return (
      <Box className="flex h-dvh items-center justify-center text-gray-500">
        正在进入客服工作台…
      </Box>
    );
  }

  return <UserSupportDesk />;
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <Box className="flex h-dvh items-center justify-center bg-white p-4">
          <ChatListSkeleton />
        </Box>
      }
    >
      <MessagesRouter />
    </Suspense>
  );
}
