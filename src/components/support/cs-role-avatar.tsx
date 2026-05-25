"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { resolveAvatarUrl } from "@/lib/avatar/default-avatars";

interface CsRoleAvatarProps {
  role?: string | null;
  src?: string | null;
  alt?: string;
  size?: number;
  isVip?: boolean;
  className?: string;
}

/** 三端统一角色头像（家长绿 / 大学生青绿 / 客服 touxiang1） */
export function CsRoleAvatar({
  role = "parent",
  src,
  alt = "",
  size = 44,
  isVip,
  className,
}: CsRoleAvatarProps) {
  const effectiveRole =
    role === "admin" ? "admin" : role === "tutor" ? "tutor" : "parent";
  const resolved = resolveAvatarUrl(
    effectiveRole === "admin" ? null : src,
    effectiveRole
  );

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full ring-2 ring-white shadow-sm",
        isVip && effectiveRole === "parent" && "ring-[#F9A825]/60",
        className
      )}
      style={{ width: size, height: size }}
    >
      <Image
        src={resolved}
        alt={alt}
        width={size}
        height={size}
        className="h-full w-full object-cover"
        sizes={`${size}px`}
        loading="lazy"
      />
    </div>
  );
}
