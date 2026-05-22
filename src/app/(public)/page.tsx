import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCachedHomeData } from "@/lib/data/home";
import { HomePageView } from "@/components/home/home-page-view";
import { SearchBarSkeleton } from "@/components/ui/skeleton";
import type { UserRole } from "@/types/database";

export const revalidate = 60;

export default async function HomePage() {
  const { tutors, requests, registeredTutorCount } = await getCachedHomeData();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let initialRole: UserRole | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    initialRole = (profile?.role as UserRole) ?? null;
  }

  return (
    <div className="min-h-dvh bg-[#f5f5f5] overflow-x-hidden">
      <div className="page-container !py-0 md:!py-6">
        <Suspense fallback={<SearchBarSkeleton />}>
          <HomePageView
            tutors={tutors}
            requests={requests}
            registeredTutorCount={registeredTutorCount}
            initialRole={initialRole}
          />
        </Suspense>
      </div>
    </div>
  );
}
