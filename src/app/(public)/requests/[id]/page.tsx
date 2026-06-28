import { Suspense } from "react";

import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { Badge } from "@/components/ui/badge";

import { TEACHING_MODE_LABELS } from "@/lib/constants";

import { MapPin, Clock, Eye, Users } from "lucide-react";

import { formatDistanceToNow } from "date-fns";

import { zhCN } from "date-fns/locale";

import { Box } from "@/components/ui/box";

import { RequestDetailActions } from "@/components/request/request-detail-actions";

import { RequestLifecycleBanner } from "@/components/request/request-lifecycle-banner";

import { RequestLifecycleBadge } from "@/components/request/request-lifecycle-badge";

import { RequestPricingDisplay } from "@/components/request/request-pricing-display";

import { RequestViewTracker } from "@/components/request/request-view-tracker";

import { RelatedOpenRequests } from "@/components/request/related-open-requests";

import { MobileBackLink } from "@/components/layout/mobile-top-bar";

import {

  isRequestGrayedInList,

  isRequestOpenForApplications,

} from "@/lib/platform/request-lifecycle";
import { isOrgRequest } from "@/lib/parent/org-request";

import type { ParentRequest } from "@/types/database";



type RequestDetailRow = ParentRequest;



interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function RequestDetailPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();



  const { data: rawRequest } = await supabase

    .from("parent_requests")

    .select("*")

    .eq("id", id)

    .single();

  const request = rawRequest as RequestDetailRow | null;



  if (!request || request.status !== "approved") {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  let isTutor = false;
  if (user) {
    const { data: viewer } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    isAdmin = viewer?.role === "admin";
    isTutor = viewer?.role === "tutor";
  }

  const isOwner = user?.id === request.user_id;
  if (request.admin_withdrawn_at && !isOwner && !isAdmin) {
    notFound();
  }



  await supabase

    .from("parent_requests")

    .update({ view_count: (request.view_count || 0) + 1 })

    .eq("id", id);



  const lifecycle = request.lifecycle_status ?? "open";
  const withdrawn = Boolean(request.admin_withdrawn_at);

  const canApply = isRequestOpenForApplications(lifecycle);

  const closed = isRequestGrayedInList(lifecycle) || lifecycle === "matching";

  const applicants = request.applicant_count ?? 0;

  const views = request.view_count ?? 0;
  const orgRequest = isOrgRequest(request);



  return (

    <Box className="page-container max-w-3xl">

      <RequestViewTracker requestId={id} />

      <MobileBackLink href="/requests" label="返回需求" />

      <Box className="card-mobile">

        {withdrawn && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p className="font-semibold">平台已撤单下架</p>
            <p className="mt-1 text-xs">该需求不再公开展示。如有疑问请联系客服。</p>
          </div>
        )}
        <RequestLifecycleBanner lifecycle={lifecycle} applicantCount={applicants} />

        <Box className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">

          <Box className="min-w-0 flex-1">

            <div className="flex flex-wrap items-center gap-2 mb-2">

              <RequestLifecycleBadge lifecycle={lifecycle} />
              {orgRequest && (
                <Badge variant="outline" className="border-[#1a56db]/40 text-[#1a56db]">
                  机构需求
                </Badge>
              )}

            </div>

            <h1 className="text-xl font-bold text-boss-dark sm:text-2xl break-words">

              {orgRequest ? request.subject : `${request.subject} · ${request.grade}`}

            </h1>

            {!orgRequest && (
            <Box className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-500">

              <span className="flex items-center gap-1">

                <MapPin className="h-4 w-4" />

                {request.region}

              </span>

              <Badge variant="gray">{TEACHING_MODE_LABELS[request.teaching_mode]}</Badge>

              <span className="flex items-center gap-1">

                <Clock className="h-4 w-4" />

                {formatDistanceToNow(new Date(request.created_at), {

                  addSuffix: true,

                  locale: zhCN,

                })}

              </span>

            </Box>
            )}
            {orgRequest && (
            <Box className="mt-3 flex flex-wrap items-center gap-3 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {formatDistanceToNow(new Date(request.created_at), {
                  addSuffix: true,
                  locale: zhCN,
                })}
              </span>
            </Box>
            )}

            <Box className="mt-3 flex flex-wrap gap-4 text-sm text-gray-500">

              <span className="inline-flex items-center gap-1">

                <Users className="h-4 w-4 text-[#00BE6E]" />

                {applicants > 0

                  ? `已有 ${applicants} 位大学生报名`

                  : "暂无人报名"}

              </span>

              <span className="inline-flex items-center gap-1">

                <Eye className="h-4 w-4" />

                {views} 次浏览

              </span>

            </Box>

          </Box>

        </Box>

        {!orgRequest && (
        <Box className="mt-6">
          <RequestPricingDisplay request={request} showTutorIncome={isTutor && !isOwner} />
        </Box>
        )}

        {!orgRequest && request.schedule && (

          <Box className="mt-6 rounded-lg bg-boss-light p-4">

            <p className="text-sm text-gray-400">时间安排</p>

            <p className="font-medium">{request.schedule}</p>

          </Box>

        )}



        <Box className="mt-8">

          <h2 className="font-semibold text-boss-dark mb-2">{orgRequest ? "需求详情" : "需求描述"}</h2>

          <p className="text-gray-600 whitespace-pre-wrap leading-relaxed">

            {request.description}

          </p>

        </Box>



        <Box className="mt-8 border-t pt-8">

          <RequestDetailActions

            requestId={request.id}

            parentUserId={request.user_id}

            isOwner={isOwner}

            lifecycleStatus={lifecycle}

            canApply={canApply}

          />

        </Box>



        {closed && !isOwner && (

          <Box className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-5">

            <h2 className="font-semibold text-boss-dark mb-3">其他可报名需求</h2>

            <Suspense

              fallback={<p className="text-sm text-gray-400">加载推荐需求…</p>}

            >

              <RelatedOpenRequests excludeId={request.id} subject={request.subject} />

            </Suspense>

          </Box>

        )}

      </Box>

    </Box>

  );

}


