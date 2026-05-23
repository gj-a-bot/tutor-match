import { HomePageSkeleton } from "@/components/home/home-page-skeleton";
import { ListSkeleton } from "@/components/ui/skeleton";

export default function PublicLoading() {
  return (
    <>
      <HomePageSkeleton />
      <div className="hidden md:block page-container">
        <ListSkeleton count={4} />
      </div>
    </>
  );
}
