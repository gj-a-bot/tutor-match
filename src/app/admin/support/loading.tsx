import { ChatListSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

export default function AdminSupportLoading() {
  return (
    <Box className="flex h-dvh items-center justify-center bg-white p-4">
      <ChatListSkeleton />
    </Box>
  );
}
