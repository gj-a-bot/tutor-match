"use client";

import { memo } from "react";
import Link from "next/link";
import { Clock, Eye, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ApplyRequestButton } from "@/components/application/apply-request-button";
import { RequestLifecycleBadge } from "@/components/request/request-lifecycle-badge";
import { RequestPricingDisplay } from "@/components/request/request-pricing-display";
import { TEACHING_MODE_LABELS } from "@/lib/constants";
import {
  formatCurrency,
  formatDateRange,
  formatWeeklyHours,
  hasCyclePricing,
  recalcStoredPricing,
} from "@/lib/platform/request-pricing";
import {
  getRequestClosedListHint,
  isRequestGrayedInList,
  isRequestOpenForApplications,
} from "@/lib/platform/request-lifecycle";
import { isOrgRequest, getOrgRequestAudience } from "@/lib/parent/org-request";
import type { ParentRequest } from "@/types/database";
import type { MineApplicationItem } from "@/app/api/applications/mine/route";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";

interface RequestCardProps {
  request: ParentRequest;
  showTutorIncome?: boolean;
  initialApplied?: boolean;
  initialApplication?: MineApplicationItem | null;
  applicationsLoaded?: boolean;
  tutorProfileId?: string | null;
}

function RequestMetaLine({
  request,
  grayed,
}: {
  request: ParentRequest;
  grayed: boolean;
}) {
  const pricing = recalcStoredPricing(request);
  const weekly = formatWeeklyHours(Number(request.lesson_hours));
  const dates = formatDateRange(request.start_date, request.end_date);
  const textCls = grayed ? "text-gray-400" : "text-gray-600";

  return (
    <div className={`mt-2 space-y-1 text-xs ${textCls}`}>
      {request.hourly_rate != null && request.hourly_rate > 0 && (
        <p className="font-medium">
          时薪 ¥{request.hourly_rate}/时
          {weekly && <span className="text-gray-400"> · {weekly}</span>}
        </p>
      )}
      {dates && <p>{dates}</p>}
      {request.detailed_address && (
        <p className="inline-flex items-start gap-1 line-clamp-2">
          <MapPin className="h-3 w-3 shrink-0 mt-0.5" />
          <span>{request.detailed_address}</span>
        </p>
      )}
      {pricing && pricing.estimatedTotalPrice > 0 && (
        <p className={`font-semibold ${grayed ? "" : "text-[#00A35C]"}`}>
          总预算 {formatCurrency(pricing.estimatedTotalPrice)}
        </p>
      )}
    </div>
  );
}

function RequestCardBody({
  request,
  showTutorIncome,
}: {
  request: ParentRequest;
  showTutorIncome: boolean;
}) {
  const cyclePricing = hasCyclePricing(request);
  const lifecycle = request.lifecycle_status ?? "open";
  const grayed = isRequestGrayedInList(lifecycle);
  const canApply = isRequestOpenForApplications(lifecycle);
  const closedHint = getRequestClosedListHint(lifecycle);
  const applicants = request.applicant_count ?? 0;
  const views = request.view_count ?? 0;
  const orgRequest = isOrgRequest(request);
  const orgAudience = getOrgRequestAudience(request);

  return (
    <Card
      className={`w-full max-w-full overflow-hidden border-l-4 transition-shadow contain-content ${
        grayed
          ? "border-l-gray-300 bg-gray-50/90 opacity-[0.92]"
          : orgAudience === "parent"
            ? "border-l-[#1a56db] hover:shadow-card-hover"
            : "border-l-[#00BE6E] hover:shadow-card-hover"
      }`}
    >
      <CardContent className="p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <RequestLifecycleBadge lifecycle={lifecycle} compact />
              {(request.featured_priority ?? 0) > 0 && (
                <Badge variant="outline" className="border-amber-300 text-[10px] text-amber-800">
                  VIP 优先
                </Badge>
              )}
              {orgAudience === "tutor" && (
                <Badge variant="outline" className="border-[#1a56db]/40 text-[10px] text-[#1a56db]">
                  机构招聘
                </Badge>
              )}
              {orgAudience === "parent" && (
                <Badge variant="outline" className="border-[#1a56db]/40 text-[10px] text-[#1a56db]">
                  机构服务
                </Badge>
              )}
              <Badge
                variant="green"
                className={`text-xs font-semibold ${grayed ? "opacity-60" : ""}`}
              >
                {request.subject}
              </Badge>
              {!orgRequest && (
                <span
                  className={`text-sm font-semibold ${grayed ? "text-gray-500" : "text-boss-dark"}`}
                >
                  {request.grade}
                </span>
              )}
            </div>
            {!orgRequest && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
              <span className="inline-flex items-center gap-0.5 font-medium text-gray-600">
                <MapPin className="h-3 w-3 shrink-0 text-gray-400" />
                {request.region}
              </span>
              <span className="text-gray-300">·</span>
              <span>{TEACHING_MODE_LABELS[request.teaching_mode]}</span>
            </div>
            )}
            {orgRequest && request.description && (
              <p className={`mt-2 text-xs line-clamp-3 ${grayed ? "text-gray-400" : "text-gray-600"}`}>
                {request.description}
              </p>
            )}
            {!orgRequest && cyclePricing && (
              <RequestMetaLine request={request} grayed={grayed} />
            )}
          </div>
          {!orgRequest && (
            <RequestPricingDisplay
              request={request}
              showTutorIncome={showTutorIncome}
              compact
            />
          )}
        </div>

        {!orgRequest && request.description?.trim() && (
          <p
            className={`mt-2 line-clamp-2 text-xs sm:text-sm ${
              grayed ? "text-gray-400" : "text-gray-500"
            }`}
          >
            {request.description}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400">
          <span className="inline-flex items-center gap-0.5">
            <Users className="h-3 w-3" />
            {orgAudience === "parent"
              ? "机构发布 · 家长可咨询客服"
              : applicants > 0
                ? `已有 ${applicants} 位大学生报名`
                : "暂无人报名"}
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Clock className="h-3 w-3" />
            {formatDistanceToNow(new Date(request.created_at), {
              addSuffix: true,
              locale: zhCN,
            })}
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Eye className="h-3 w-3" />
            {views} 次浏览
          </span>
        </div>

        {closedHint && (
          <p className="mt-2 text-xs font-medium text-gray-500">{closedHint}</p>
        )}

        {!canApply && !closedHint && lifecycle === "matching" && (
          <p className="mt-2 text-xs text-amber-700">客服匹配中，暂不可报名</p>
        )}

        {grayed && !showTutorIncome && (
          <div className="mt-2 rounded-lg border border-gray-200 bg-white/60 px-2.5 py-1.5 text-center text-xs text-gray-500">
            报名已关闭
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RequestCardComponent({
  request,
  showTutorIncome = false,
  initialApplied = false,
  initialApplication = null,
  applicationsLoaded = false,
  tutorProfileId,
}: RequestCardProps) {
  const lifecycle = request.lifecycle_status ?? "open";
  const grayed = isRequestGrayedInList(lifecycle);

  if (showTutorIncome) {
    return (
      <div className="block w-full max-w-full active:scale-[0.99]">
        <RequestCardBody request={request} showTutorIncome />
        <div className="mt-2 px-3.5 pb-3.5 sm:px-4 sm:pb-4">
          <ApplyRequestButton
            requestId={request.id}
            requestTitle={`${request.subject} · ${request.grade}`}
            lifecycle={lifecycle}
            initialApplied={initialApplied || Boolean(initialApplication)}
            initialApplication={initialApplication}
            applicationsLoaded={applicationsLoaded}
            tutorProfileId={tutorProfileId}
          />
        </div>
      </div>
    );
  }

  return (
    <Link
      href={`/requests/${request.id}`}
      className={`block w-full max-w-full group active:scale-[0.99] ${grayed ? "pointer-events-auto" : ""}`}
    >
      <RequestCardBody request={request} showTutorIncome={false} />
    </Link>
  );
}

export const RequestCard = memo(RequestCardComponent);
