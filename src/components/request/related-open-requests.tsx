import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { REQUEST_BROWSE_SELECT } from "@/lib/platform/request-lifecycle";
import { RequestLifecycleBadge } from "@/components/request/request-lifecycle-badge";
import type { ParentRequest } from "@/types/database";

interface RelatedOpenRequestsProps {
  excludeId: string;
  subject?: string;
}

export async function RelatedOpenRequests({
  excludeId,
  subject,
}: RelatedOpenRequestsProps) {
  const supabase = await createClient();

  let query = supabase
    .from("parent_requests")
    .select(REQUEST_BROWSE_SELECT)
    .eq("status", "approved")
    .eq("lifecycle_status", "open")
    .is("admin_withdrawn_at", null)
    .neq("id", excludeId)
    .order("created_at", { ascending: false })
    .limit(5);

  if (subject) {
    query = query.eq("subject", subject);
  }

  const { data } = await query;
  const requests = (data ?? []) as ParentRequest[];

  if (requests.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        暂无其他可报名需求，请稍后再来或
        <Link href="/requests" className="text-[#00BE6E] hover:underline mx-1">
          浏览全部
        </Link>
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {requests.map((r) => (
        <li key={r.id}>
          <Link
            href={`/requests/${r.id}`}
            className="flex items-center justify-between gap-2 rounded-lg border bg-white p-3 transition-colors hover:border-[#00BE6E]/40 hover:bg-[#E8FFF3]/30"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-boss-dark">
                {r.subject} · {r.grade}
              </p>
              <p className="text-xs text-gray-500">{r.region}</p>
            </div>
            <RequestLifecycleBadge lifecycle="open" compact />
          </Link>
        </li>
      ))}
    </ul>
  );
}
