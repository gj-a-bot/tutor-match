import { ListSkeleton, SearchBarSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <SearchBarSkeleton />
      <div className="mt-12">
        <ListSkeleton count={6} />
      </div>
    </div>
  );
}
