"use client";

import Link from "next/link";
import { Box } from "@/components/ui/box";
import { Badge } from "@/components/ui/badge";
import { formatTutorHourlyRate } from "@/lib/tutor/hourly-rate-display";

interface ContactIntentMeta {
  type?: string;
  parent?: { id: string; name: string };
  tutor?: {
    profileId?: string;
    userId?: string;
    name?: string;
    school?: string;
    subjects?: string[];
    hourlyRate?: number;
  };
  request?: {
    id: string;
    subject: string;
    grade: string;
    region: string;
    budgetMin?: number | null;
    budgetMax?: number | null;
  } | null;
}

export function SupportContextCards({
  metadata,
}: {
  metadata: Record<string, unknown> | null | undefined;
}) {
  if (!metadata || metadata.type !== "contact_intent") return null;

  const meta = metadata as ContactIntentMeta;
  const tutor = meta.tutor;
  const request = meta.request;

  return (
    <Box className="mt-2 grid gap-2 sm:grid-cols-2">
      {tutor?.profileId && (
        <Box className="rounded-lg border bg-white p-3 text-left shadow-sm">
          <p className="text-xs font-medium text-gray-500">学习伙伴</p>
          <p className="mt-1 font-semibold text-boss-dark">{tutor.name}</p>
          <p className="text-xs text-gray-500">{tutor.school}</p>
          <Box className="mt-2 flex flex-wrap gap-1">
            {(tutor.subjects || []).slice(0, 4).map((s) => (
              <Badge key={s} variant="green" className="text-[10px]">
                {s}
              </Badge>
            ))}
          </Box>
          <p className="mt-2 text-sm text-[#00A35C]">
            {formatTutorHourlyRate(tutor.hourlyRate)}
          </p>
          <Link
            href={`/tutors/${tutor.profileId}`}
            className="mt-2 inline-block text-xs text-[#00BE6E] hover:underline"
          >
            查看简历 →
          </Link>
        </Box>
      )}
      {request && (
        <Box className="rounded-lg border bg-white p-3 text-left shadow-sm">
          <p className="text-xs font-medium text-gray-500">家长需求</p>
          <p className="mt-1 font-semibold text-boss-dark">
            {request.subject} · {request.grade}
          </p>
          <p className="text-xs text-gray-500">{request.region}</p>
          {(request.budgetMin != null || request.budgetMax != null) && (
            <p className="mt-2 text-sm text-gray-600">
              预算：¥{request.budgetMin ?? "?"}-{request.budgetMax ?? "?"}/时
            </p>
          )}
          <Link
            href={`/requests/${request.id}`}
            className="mt-2 inline-block text-xs text-[#00BE6E] hover:underline"
          >
            查看需求 →
          </Link>
        </Box>
      )}
    </Box>
  );
}
