import { FilterSkeleton, ListSkeleton, SearchBarSkeleton } from "@/components/ui/skeleton";

export default function ParentHubLoading() {
  return (
    <div className="page-container">
      <div className="mb-4 h-12 animate-pulse rounded-lg bg-gray-100" />
      <div className="mb-6 h-20 animate-pulse rounded-2xl bg-gray-100" />
      <SearchBarSkeleton />
      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <FilterSkeleton />
        <ListSkeleton count={6} />
      </div>
    </div>
  );
}
