import { ChatListSkeleton } from "@/components/ui/skeleton";

export default function MessagesLoading() {
  return (
    <div className="mx-auto flex h-[calc(100dvh-3.5rem)] max-w-6xl p-4">
      <ChatListSkeleton />
    </div>
  );
}
