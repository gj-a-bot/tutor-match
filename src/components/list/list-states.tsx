import { Inbox } from "lucide-react";
import { ListSkeleton } from "@/components/ui/skeleton";
import { NetworkFallback } from "@/components/common/network-fallback";

export function BrowseListSkeleton({
  count = 6,
  layout = "grid",
}: {
  count?: number;
  layout?: "grid" | "single";
}) {
  if (layout === "single") {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="rounded-xl border bg-white p-4">
            <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
            <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-gray-200" />
            <div className="mt-3 h-8 w-full animate-pulse rounded-lg bg-gray-100" />
          </div>
        ))}
      </div>
    );
  }
  return <ListSkeleton count={count} />;
}

export function BrowseListEmpty({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white py-16 px-6 text-center">
      <Inbox className="h-10 w-10 text-gray-300" />
      <p className="mt-3 text-sm font-medium text-gray-600">{message}</p>
      <p className="mt-1 text-xs text-gray-400">试试调整筛选条件</p>
    </div>
  );
}

export function BrowseListError({
  message,
  onRetry,
  retrying,
}: {
  message?: string;
  onRetry: () => void;
  retrying?: boolean;
}) {
  return (
    <NetworkFallback
      title="网络异常，请重试"
      description={message ?? "加载失败，请检查网络后重试"}
      onRetry={onRetry}
      retrying={retrying}
    />
  );
}
