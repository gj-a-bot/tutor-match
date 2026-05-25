"use client";

import dynamic from "next/dynamic";
import { ChatListSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

const AdminSupportDesk = dynamic(
  () =>
    import("@/components/support/admin-support-desk").then((m) => ({
      default: m.AdminSupportDesk,
    })),
  {
    ssr: false,
    loading: () => (
      <Box className="flex h-dvh items-center justify-center bg-white p-4">
        <ChatListSkeleton />
      </Box>
    ),
  }
);

export function AdminSupportPageClient() {
  return <AdminSupportDesk />;
}
