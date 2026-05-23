import { Skeleton } from "@/components/ui/skeleton";

/** 移动端首页骨架，与 MobileHomePage 布局对齐 */
export function HomePageSkeleton() {
  return (
    <div className="md:hidden space-y-2.5 px-3 pt-2.5 pb-24">
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-[200px] w-full rounded-2xl" />
      <Skeleton className="h-[120px] w-full rounded-2xl" />
      <Skeleton className="h-[100px] w-full rounded-2xl" />
      <div className="flex gap-2 overflow-hidden">
        <Skeleton className="h-[140px] w-[156px] shrink-0 rounded-xl" />
        <Skeleton className="h-[140px] w-[156px] shrink-0 rounded-xl" />
      </div>
    </div>
  );
}
