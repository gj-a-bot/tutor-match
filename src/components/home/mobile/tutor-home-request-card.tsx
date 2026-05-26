"use client";

import { MapPin, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";
import { ApplyRequestButton } from "@/components/application/apply-request-button";
import { ApplicationStatusBadge } from "@/components/application/application-status-badge";
import type { MineApplicationItem } from "@/app/api/applications/mine/route";
import { RequestLifecycleBadge } from "@/components/request/request-lifecycle-badge";
import { TEACHING_MODE_LABELS } from "@/lib/constants";
import {
  formatCurrency,
  resolveRequestTotalPrice,
} from "@/lib/platform/request-pricing";
import type { ParentRequest } from "@/types/database";

interface TutorHomeRequestCardProps {
  request: ParentRequest;
  initialApplied?: boolean;
  application?: MineApplicationItem | null;
}

export function TutorHomeRequestCard({
  request,
  initialApplied = false,
  application = null,
}: TutorHomeRequestCardProps) {
  const lifecycle = request.lifecycle_status ?? "open";
  const totalPrice = resolveRequestTotalPrice(request);
  const applicants = request.applicant_count ?? 0;

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_2px_12px_rgba(0,0,0,0.06)]">
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <RequestLifecycleBadge lifecycle={lifecycle} compact />
              {(request.featured_priority ?? 0) > 0 && (
                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                  VIP 优先
                </span>
              )}
              {application && (
                <ApplicationStatusBadge
                  label={application.label}
                  tone={application.tone}
                  size="sm"
                />
              )}
              <span className="rounded-md bg-[#E8FFF3] px-1.5 py-0.5 text-[11px] font-semibold text-[#009A59]">
                {request.subject}
              </span>
              <span className="text-sm font-bold text-[#1a1a1a]">{request.grade}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[11px] text-gray-500">
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="h-3 w-3" />
                {request.region}
              </span>
              <span>{TEACHING_MODE_LABELS[request.teaching_mode]}</span>
            </div>
            {request.description && (
              <p className="mt-1.5 line-clamp-2 text-xs text-gray-500">{request.description}</p>
            )}
            <div className="mt-1.5 flex items-center gap-2 text-[10px] text-gray-400">
              <span className="inline-flex items-center gap-0.5">
                <Clock className="h-3 w-3" />
                {formatDistanceToNow(new Date(request.created_at), {
                  addSuffix: true,
                  locale: zhCN,
                })}
              </span>
              {applicants > 0 && <span>{applicants} 人已报名</span>}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[10px] text-gray-400">总费用</p>
            <p className="text-xl font-black leading-tight text-[#FF6F00]">
              {totalPrice != null ? formatCurrency(totalPrice) : "面议"}
            </p>
          </div>
        </div>

        <div className="mt-3">
          <ApplyRequestButton
            requestId={request.id}
            requestTitle={`${request.subject} · ${request.grade}`}
            lifecycle={lifecycle}
            initialApplied={initialApplied}
            initialApplication={application}
            applicationsLoaded
            size="compact"
          />
        </div>
      </div>
    </article>
  );
}
