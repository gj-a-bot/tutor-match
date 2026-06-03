"use client";

import Link from "next/link";
import type { MatchRecommendationTutor, TutorMatchMessageMetadata } from "@/types/ai";

export function AiChatMatchCards({
  metadata,
}: {
  metadata: TutorMatchMessageMetadata;
}) {
  if (!metadata.tutors?.length) return null;

  return (
    <div className="mt-2 space-y-2 border-t border-gray-200/80 pt-2">
      {metadata.tutors.slice(0, 5).map((tutor, i) => (
        <MatchCard key={tutor.tutor_profile_id} tutor={tutor} rank={i + 1} />
      ))}
    </div>
  );
}

function MatchCard({
  tutor,
  rank,
}: {
  tutor: MatchRecommendationTutor;
  rank: number;
}) {
  return (
    <Link
      href={`/tutors/${tutor.tutor_profile_id}`}
      className="block rounded-xl border border-[#00BE6E]/20 bg-white px-3 py-2.5 transition-colors active:bg-[#00BE6E]/5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-800">
            <span className="mr-1.5 text-[#00BE6E]">#{rank}</span>
            {tutor.name}
            <span className="ml-1.5 text-xs font-normal text-gray-400">
              {tutor.school}
            </span>
          </p>
          {tutor.reasons.length > 0 && (
            <p className="mt-0.5 truncate text-xs text-gray-500">
              {tutor.reasons.slice(0, 2).join(" · ")}
            </p>
          )}
        </div>
        <span className="shrink-0 rounded-full bg-[#00BE6E]/10 px-2 py-0.5 text-xs font-medium text-[#00A35C]">
          {tutor.score}分
        </span>
      </div>
    </Link>
  );
}
