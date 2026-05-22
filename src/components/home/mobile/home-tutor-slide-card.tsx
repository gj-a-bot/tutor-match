"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Headphones } from "lucide-react";
import { OptimizedAvatar } from "@/components/common/optimized-avatar";
import { AuthGatedLink } from "@/components/auth/auth-gated-link";
import type { TutorProfile } from "@/types/database";

interface HomeTutorSlideCardProps {
  tutor: TutorProfile;
  requireAuth?: boolean;
}

export function HomeTutorSlideCard({ tutor, requireAuth = false }: HomeTutorSlideCardProps) {
  const completed = tutor.completed_order_count ?? tutor.order_count ?? 0;
  const subjects = (tutor.subjects || []).slice(0, 3).join(" · ");

  const inner = (
    <motion.div
      whileTap={{ scale: 0.98 }}
      className="flex w-[156px] shrink-0 flex-col rounded-xl border border-[#FFE082]/40 bg-white p-2.5 shadow-sm"
    >
      <div className="flex items-center gap-2">
        <OptimizedAvatar
          src={tutor.avatar_url}
          alt={tutor.name}
          fallback={tutor.name}
          size={44}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-bold text-[#1a1a1a]">{tutor.name}</p>
          <p className="truncate text-[9px] text-gray-500">{tutor.school}</p>
        </div>
      </div>
      <p className="mt-1.5 line-clamp-1 text-[10px] text-gray-600">{subjects || "多科目辅导"}</p>
      <div className="mt-1.5 flex items-baseline justify-between">
        <span className="text-[15px] font-black text-[#F9A825]">
          ¥{tutor.hourly_rate}
          <span className="text-[9px] font-medium text-gray-400">/时</span>
        </span>
        <span className="text-[9px] text-gray-400">已接{completed}单</span>
      </div>
      <div className="mt-2 flex h-8 w-full items-center justify-center gap-1 rounded-lg bg-[#FFD54F] text-[10px] font-bold text-[#1a1a1a]">
        <Headphones className="h-3 w-3" />
        联系客服
      </div>
    </motion.div>
  );

  if (requireAuth) {
    return (
      <AuthGatedLink href={`/tutors/${tutor.id}`} className="shrink-0">
        {inner}
      </AuthGatedLink>
    );
  }

  return inner;
}
