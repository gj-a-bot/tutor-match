import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { TEACHING_MODE_LABELS } from "@/lib/constants";
import { MapPin, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";
import { Box } from "@/components/ui/box";
import { RequestDetailActions } from "@/components/request/request-detail-actions";

interface PageProps {
  params: { id: string };
}

export default async function RequestDetailPage({ params }: PageProps) {
  const { id } = params;
  const supabase = await createClient();

  const { data: request } = await supabase
    .from("parent_requests")
    .select("*, profiles(*)")
    .eq("id", id)
    .single();

  if (!request || request.status !== "approved") {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  await supabase
    .from("parent_requests")
    .update({ view_count: (request.view_count || 0) + 1 })
    .eq("id", id);

  const budget =
    request.budget_min && request.budget_max
      ? `¥${request.budget_min} - ${request.budget_max} / 时`
      : request.budget_max
        ? `¥${request.budget_max} / 时以内`
        : "面议";

  const isOwner = user?.id === request.user_id;

  return (
    <Box className="mx-auto max-w-3xl px-4 py-8 lg:px-8">
      <Box className="rounded-2xl border bg-white p-8 shadow-card">
        <Box className="flex flex-wrap items-start justify-between gap-4">
          <Box>
            <h1 className="text-2xl font-bold text-boss-dark">
              {request.subject} · {request.grade}
            </h1>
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
          </Box>
          <p className="text-2xl font-bold text-[#00BE6E]">{budget}</p>
        </Box>

        {request.schedule && (
          <Box className="mt-6 rounded-lg bg-boss-light p-4">
            <p className="text-sm text-gray-400">时间安排</p>
            <p className="font-medium">{request.schedule}</p>
          </Box>
        )}

        <Box className="mt-8">
          <h2 className="font-semibold text-boss-dark mb-2">需求描述</h2>
          <p className="text-gray-600 whitespace-pre-wrap leading-relaxed">
            {request.description}
          </p>
        </Box>

        <Box className="mt-8 border-t pt-8">
          <RequestDetailActions
            requestId={request.id}
            parentUserId={request.user_id}
            isOwner={isOwner}
          />
        </Box>
      </Box>
    </Box>
  );
}
