import { Suspense } from "react";
import { getInitialRole } from "@/lib/auth/get-initial-role";
import { getCachedHomeTutors } from "@/lib/data/home-tutors";
import { HomePageView } from "@/components/home/home-page-view";
import { HomePageSkeleton } from "@/components/home/home-page-skeleton";

export const revalidate = 60;

export default async function HomePage() {
  const [{ tutors, registeredTutorCount }, initialRole] = await Promise.all([
    getCachedHomeTutors(),
    getInitialRole(),
  ]);

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#f5f5f5]">
      <div className="page-container !py-0 md:!py-6">
        <Suspense fallback={<HomePageSkeleton />}>
          <HomePageView
            tutors={tutors}
            registeredTutorCount={registeredTutorCount}
            initialRole={initialRole}
          />
        </Suspense>
      </div>
    </div>
  );
}
