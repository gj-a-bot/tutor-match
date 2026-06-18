import Link from "next/link";
import { redirect } from "next/navigation";
import { FilePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isVipParent } from "@/lib/platform/membership";
import { getParentBrowseContext } from "@/lib/platform/parent-browse-context";
import {
  fetchInterestedTutorsForParent,
  fetchParentExposureStats,
} from "@/lib/platform/request-views";
import { ParentDemandPanel } from "@/components/parent/parent-demand-panel";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/types/database";

export const revalidate = 0;

export default async function MyInterestedTutorsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirect=/my-interested-tutors");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id,role,parent_membership,parent_contact_quota,parent_quota_period,vip_expires_at,is_banned,ban_until,replacement_contact_bonus,proactive_contact_frozen"
    )
    .eq("id", user.id)
    .single();

  if (!profile || profile.role === "tutor") {
    redirect("/requests");
  }

  if (profile.role === "admin") {
    redirect("/tutors");
  }

  const isVip = isVipParent(profile as Profile);
  const browseCtx = await getParentBrowseContext(supabase, profile as Profile);

  const [tutors, stats] = await Promise.all([
    fetchInterestedTutorsForParent(supabase, user.id),
    fetchParentExposureStats(supabase, user.id),
  ]);

  return (
    <div className="page-container">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-boss-dark sm:text-2xl">辅导</h1>
          <p className="mt-1 text-sm text-gray-500">
            学长学姐 · 仅显示对您当前需求有互动的大学生
          </p>
        </div>
        <Link href="/requests/new" className="shrink-0">
          <Button variant="boss" size="sm">
            <FilePlus className="mr-1 h-4 w-4" />
            发布需求
          </Button>
        </Link>
      </div>

      <ParentDemandPanel
        tutors={tutors}
        stats={stats}
        isVip={isVip}
        contactQuota={browseCtx.contactQuota}
        replacementContactBonus={browseCtx.replacementContactBonus}
        proactiveContactFrozen={browseCtx.proactiveContactFrozen}
        lockedContactTutorId={browseCtx.lockedContactTutorId}
      />
    </div>
  );
}
