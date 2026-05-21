"use client";

import { memo } from "react";
import { Headphones } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface TutorCardContactProps {
  tutorUserId: string;
  tutorName: string;
  isVip?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

function TutorCardContactComponent({
  tutorUserId,
  tutorName,
  isVip = true,
  disabled = false,
  disabledReason,
}: TutorCardContactProps) {
  const router = useRouter();

  const handleContact = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    if (!isVip) {
      router.push("/membership");
      return;
    }
    try {
      const res = await fetch("/api/platform/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent: "contact_tutor",
          relatedTutorId: tutorUserId,
          summary: `家长希望联系学习伙伴：${tutorName}`,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push(data.redirect ?? "/messages");
      } else if (data.code === "VIP_REQUIRED") {
        router.push("/membership");
      }
    } catch {
      router.push("/messages");
    }
  };

  return (
    <div className="mt-3 w-full sm:mt-0">
      <Button
        type="button"
        variant="boss"
        size="sm"
        className="h-10 w-full text-sm font-semibold sm:w-auto sm:min-w-[100px]"
        onClick={handleContact}
        disabled={disabled}
      >
        <Headphones className="mr-1.5 h-4 w-4" />
        {disabled ? disabledReason ?? "暂不可联系" : isVip ? "联系 TA" : "升级联系"}
      </Button>
    </div>
  );
}

export const TutorCardContact = memo(TutorCardContactComponent);
