"use client";

import { memo } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface OptimizedAvatarProps {
  src?: string | null;
  alt: string;
  fallback: string;
  size?: number;
  className?: string;
}

function OptimizedAvatarComponent({
  src,
  alt,
  fallback,
  size = 56,
  className,
}: OptimizedAvatarProps) {
  const initials = fallback.slice(0, 1);

  if (src) {
    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-full border-2 border-[#E8FFF3] bg-[#E8FFF3]",
          className
        )}
        style={{ width: size, height: size }}
      >
        <Image
          src={src}
          alt={alt}
          width={size}
          height={size}
          className="object-cover"
          sizes={`${size}px`}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border-2 border-[#E8FFF3] bg-[#E8FFF3] font-semibold text-[#00A35C]",
        className
      )}
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
}

export const OptimizedAvatar = memo(OptimizedAvatarComponent);
