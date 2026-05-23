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
  formatExpectedDuration,
  formatLessonSchedule,
  hasCyclePricing,
} from "@/lib/platform/request-pricing";
import {
  getRequestClosedListHint,
  isRequestGrayedInList,
  isRequestOpenForApplications,
} from "@/lib/platform/request-lifecycle";
import type { ParentRequest } from "@/types/database";
import type { MineApplicationItem } from "@/app/api/applications/mine/route";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";

interface RequestCardProps {
  request: ParentRequest;
  /** 大学生浏览列表时展示预计到手 + 接单按钮 */
  showTutorIncome?: boolean;
  initialApplied?: boolean;
  initialApplication?: MineApplicationItem | null;
  applicationsLoaded?: boolean;
  tutorProfileId?: string | null;
}

function RequestCardBody({
  request,
  showTutorIncome,
}: {
  request: ParentRequest;
  showTutorIncome: boolean;
}) {
  const cyclePricing = hasCyclePricing(request);
  const scheduleLine = formatLessonSchedule(
    request.lesson_frequency,
    Number(request.lesson_hours),
    request.lesson_frequency_text
  );
  const durationLabel = formatExpectedDuration(request);

  const lifecycle = request.lifecycle_status ?? "open";
  const grayed = isRequestGrayedInList(lifecycle);
  const canApply = isRequestOpenForApplications(lifecycle);
  const closedHint = getRequestClosedListHint(lifecycle);
  const applicants = request.applicant_count ?? 0;
  const views = request.view_count ?? 0;

  return (
    <Card
      className={`w-full max-w-full overflow-hidden border-l-4 transition-shadow contain-content ${
        grayed
          ? "border-l-gray-300 bg-gray-50/90 opacity-[0.92]"
          : "border-l-[#00BE6E] hover:shadow-card-hover"
      }`}
    >
      <CardContent className="p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <RequestLifecycleBadge lifecycle={lifecycle} compact />
              <Badge
                variant="green"
                className={`text-xs font-semibold ${grayed ? "opacity-60" : ""}`}
              >
                {request.subject}
              </Badge>
              <span
                className={`text-sm font-semibold ${grayed ? "text-gray-500" : "text-boss-dark"}`}
              >
                {request.grade}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
              <span className="inline-flex items-center gap-0.5 font-medium text-gray-600">
                <MapPin className="h-3 w-3 shrink-0 text-gray-400" />
                {request.region}
              </span>
              <span className="text-gray-300">·</span>
              <span>{TEACHING_MODE_LABELS[request.teaching_mode]}</span>
            </div>
            {cyclePricing && scheduleLine && (
              <p className={`mt-1 text-xs ${grayed ? "text-gray-400" : "text-gray-600"}`}>
                {scheduleLine}
                {durationLabel && (
                  <span className="text-gray-400"> · {durationLabel}</span>
                )}
                {request.detailed_address && (
                  <span className="text-gray-400"> · {request.detailed_address}</span>
                )}
              </p>
            )}
          </div>
          <RequestPricingDisplay
            request={request}
            showTutorIncome={showTutorIncome}
            compact
          />
        </div>

        <p
          className={`mt-2 line-clamp-1 text-xs sm:line-clamp-2 sm:text-sm ${
            grayed ? "text-gray-400" : "text-gray-500"
          }`}
        >
          {request.description}
        </p>

        {cyclePricing && !showTutorIncome && (
          <p className="mt-1.5 text-[11px] text-gray-400">
            含平台服务保障费 ¥{Math.round(Number(request.platform_service_fee ?? 0))}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400">
          <span className="inline-flex items-center gap-0.5">
            <Users className="h-3 w-3" />
            {applicants > 0 ? `已有 ${applicants} 位大学生报名` : "暂无人报名"}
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
