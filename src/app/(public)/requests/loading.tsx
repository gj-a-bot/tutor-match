import { FilterSkeleton, ListSkeleton, SearchBarSkeleton } from "@/components/ui/skeleton";

export default function RequestsLoading() {
  return (
    <div className="page-container">
      <SearchBarSkeleton />
      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <FilterSkeleton />
        <ListSkeleton count={4} />
      </div>
    </div>
  );
}
