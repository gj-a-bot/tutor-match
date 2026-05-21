import { FilterSkeleton, ListSkeleton, SearchBarSkeleton } from "@/components/ui/skeleton";

export default function TutorsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
      <SearchBarSkeleton />
      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <FilterSkeleton />
        <ListSkeleton count={6} />
      </div>
    </div>
  );
}
