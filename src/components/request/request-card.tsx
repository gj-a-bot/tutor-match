import { memo } from "react";
import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { TEACHING_MODE_LABELS } from "@/lib/constants";
import type { ParentRequest } from "@/types/database";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";

interface RequestCardProps {
  request: ParentRequest;
}

function RequestCardComponent({ request }: RequestCardProps) {
  const budget =
    request.budget_min && request.budget_max
      ? `¥${request.budget_min}-${request.budget_max}`
      : request.budget_max
        ? `¥${request.budget_max}以内`
        : "面议";

  return (
    <Link href={`/requests/${request.id}`} className="block w-full max-w-full group active:scale-[0.99]">
      <Card className="w-full max-w-full overflow-hidden border-l-4 border-l-[#00BE6E] transition-shadow contain-content hover:shadow-card-hover">
        <CardContent className="p-3.5 sm:p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="green" className="text-xs font-semibold">
                  {request.subject}
                </Badge>
                <span className="text-sm font-semibold text-boss-dark">{request.grade}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
                <span className="inline-flex items-center gap-0.5 font-medium text-gray-700">
                  <MapPin className="h-3 w-3 shrink-0 text-[#00BE6E]" />
                  {request.region}
                </span>
                <span className="text-gray-300">·</span>
                <span>{TEACHING_MODE_LABELS[request.teaching_mode]}</span>
              </div>
            </div>
            <span className="shrink-0 text-base font-bold text-[#00BE6E] sm:text-lg">{budget}</span>
          </div>
          <p className="mt-2 line-clamp-1 text-xs text-gray-500 sm:line-clamp-2 sm:text-sm">
            {request.description}
          </p>
          <div className="mt-2 flex items-center justify-end gap-1 text-[11px] text-gray-400">
            <Clock className="h-3 w-3" />
            {formatDistanceToNow(new Date(request.created_at), {
              addSuffix: true,
              locale: zhCN,
            })}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export const RequestCard = memo(RequestCardComponent);
