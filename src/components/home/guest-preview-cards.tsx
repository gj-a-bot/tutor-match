"use client";

import { OptimizedAvatar } from "@/components/common/optimized-avatar";
import { formatTutorHourlyRate } from "@/lib/tutor/hourly-rate-display";
import type { ParentRequest, TutorProfile } from "@/types/database";

export function GuestTutorPreview({ tutor }: { tutor: TutorProfile }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-gray-100 bg-white p-3.5 shadow-local">
      <OptimizedAvatar src={tutor.avatar_url} alt={tutor.name} fallback={tutor.name} size={48} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-[#1a1a1a]">{tutor.name}</p>
        <p className="text-xs text-gray-500 mt-0.5">{tutor.school}</p>
        <p className="text-xs text-gray-400 mt-1 line-clamp-1">
          {(tutor.subjects || []).join("、")}
        </p>
        <p className="mt-1.5 text-sm font-bold text-[#F9A825]">
          {formatTutorHourlyRate(tutor.hourly_rate)}
        </p>
      </div>
    </div>
  );
}

export function GuestRequestPreview({ request }: { request: ParentRequest }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-3.5 shadow-local">
      <p className="font-semibold text-[#1a1a1a]">
        {request.subject} · {request.grade}
      </p>
      <p className="text-xs text-gray-500 mt-1">{request.region}</p>
      <p className="text-xs text-gray-400 mt-2 line-clamp-2">{request.description}</p>
    </div>
  );
}
