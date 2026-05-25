"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SupportIntent } from "@/types/platform";

interface ContactSupportButtonProps {
  intent: SupportIntent;
  relatedTutorId?: string;
  relatedRequestId?: string;
  relatedApplicationId?: string;
  summary?: string;
  label?: string;
  size?: "default" | "sm" | "lg";
  className?: string;
  disabled?: boolean;
  disabledReason?: string;
}

export function ContactSupportButton({
  intent,
  relatedTutorId,
  relatedRequestId,
  relatedApplicationId,
  summary,
  label = "联系平台客服撮合",
  size = "lg",
  className,
  disabled = false,
  disabledReason,
}: ContactSupportButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClick = async () => {
    if (disabled) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/platform/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent,
          relatedTutorId,
          relatedRequestId,
          relatedApplicationId,
          summary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "VIP_REQUIRED" || data.code === "QUOTA_EXCEEDED") {
          router.push("/membership");
          return;
        }
        setError(data.error || "联系客服失败");
        setLoading(false);
        return;
      }
      router.push(data.redirect);
    } catch {
      setError("网络错误，请稍后重试");
      setLoading(false);
    }
  };

  return (
    <div>
      <Button
        variant="boss"
        size={size}
        className={cn("w-full sm:w-auto", className)}
        onClick={handleClick}
        disabled={loading || disabled}
      >
        <Headphones className="mr-2 h-5 w-5" />
        {loading ? "正在接入客服…" : label}
      </Button>
      {disabled && disabledReason && (
        <p className="mt-2 text-sm text-amber-700">{disabledReason}</p>
      )}
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      <p className="mt-2 text-xs text-gray-500">
        为保障学习交流安全，联系将由平台客服审核后撮合，不支持私下交换联系方式。
      </p>
    </div>
  );
}

