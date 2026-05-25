import { Skeleton } from "@/components/ui/skeleton";

export default function MembershipLoading() {
  return (
    <div className="page-container max-w-lg space-y-4">
      <Skeleton className="mx-auto h-12 w-12 rounded-full" />
      <Skeleton className="h-8 w-48 mx-auto" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-12 w-full rounded-xl" />
    </div>
  );
}
