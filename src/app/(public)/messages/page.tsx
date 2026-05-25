import { Suspense } from "react";
import { MessagesPageClient } from "@/components/messages/messages-page-client";
import { ChatListSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <Box className="flex h-dvh items-center justify-center bg-white p-4">
          <ChatListSkeleton />
        </Box>
      }
    >
      <MessagesPageClient />
    </Suspense>
  );
}
