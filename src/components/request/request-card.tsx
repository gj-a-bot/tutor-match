import { memo } from "react";
import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { Box } from "@/components/ui/box";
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
      ? `¥${request.budget_min}-${request.budget_max}/时`
      : request.budget_max
        ? `¥${request.budget_max}/时以内`
        : "面议";

  return (
    <Link href={`/requests/${request.id}`} className="block w-full max-w-full group">
      <Card className="w-full max-w-full overflow-hidden transition-shadow duration-200 hover:shadow-card-hover hover:border-[#00BE6E]/30 contain-content active:scale-[0.99]">
        <CardContent className="p-4 sm:p-5">
          <Box className="flex items-start justify-between gap-2 sm:gap-3">
            <Box className="min-w-0 flex-1">
              <h3 className="font-semibold text-boss-dark group-hover:text-[#00BE6E] transition-colors break-words">
                {request.subject} · {request.grade}
              </h3>
              <Box className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-500">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>{request.region}</span>
                <span className="text-gray-300">|</span>
                <span>{TEACHING_MODE_LABELS[request.teaching_mode]}</span>
              </Box>
            </Box>
            <span className="shrink-0 text-lg font-bold text-[#00BE6E]">{budget}</span>
          </Box>
          <p className="mt-3 line-clamp-2 text-sm text-gray-600">{request.description}</p>
          <Box className="mt-4 flex items-center justify-between">
            <Badge variant="green">{request.subject}</Badge>
            <Box className="flex items-center gap-1 text-xs text-gray-400">
              <Clock className="h-3.5 w-3.5" />
              {formatDistanceToNow(new Date(request.created_at), { addSuffix: true, locale: zhCN })}
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Link>
  );
}

export const RequestCard = memo(RequestCardComponent);
