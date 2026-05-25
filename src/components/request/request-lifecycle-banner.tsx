import { RequestLifecycleBadge } from "@/components/request/request-lifecycle-badge";
import {
  getRequestDetailClosedMessage,
  isRequestGrayedInList,
  REQUEST_LIFECYCLE_LABEL,
} from "@/lib/platform/request-lifecycle";
import type { RequestLifecycleStatus } from "@/types/platform";

export function RequestLifecycleBanner({
  lifecycle,
  applicantCount,
}: {
  lifecycle?: RequestLifecycleStatus | string | null;
  applicantCount?: number;
}) {
  const status = lifecycle ?? "open";
  if (status === "open") return null;

  const closedMsg = getRequestDetailClosedMessage(status);
  const grayed = isRequestGrayedInList(status);
  const label = REQUEST_LIFECYCLE_LABEL[status as RequestLifecycleStatus] ?? status;

  return (
    <div
      className={
        grayed
          ? "mb-4 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700"
          : "mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <RequestLifecycleBadge lifecycle={status} />
        <p className="font-semibold">{closedMsg ?? label}</p>
      </div>
      {status === "assigned" || status === "in_progress" ? (
        <p className="mt-2 text-xs text-gray-600">已匹配老师，不再接受新报名</p>
      ) : null}
      {status === "completed" && (
        <p className="mt-2 text-xs text-gray-600">该学习需求已结束，感谢关注</p>
      )}
      {status === "matching" && (
        <p className="mt-2 text-xs text-amber-800">平台客服正在为您匹配，暂不接受新投递</p>
      )}
      {status === "cancelled" && (
        <p className="mt-2 text-xs text-gray-600">该需求已取消</p>
      )}
      {(applicantCount ?? 0) > 0 && grayed && (
        <p className="mt-1 text-xs text-gray-500">共有 {applicantCount} 位学习伙伴曾报名</p>
      )}
    </div>
  );
}
