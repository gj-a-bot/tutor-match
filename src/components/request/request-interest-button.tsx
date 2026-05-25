"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface RequestInterestButtonProps {
  requestId: string;
  className?: string;
}

export function RequestInterestButton({ requestId, className }: RequestInterestButtonProps) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleClick = async () => {
    if (loading || done) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/requests/${requestId}/track-view`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interested: true }),
      });
      if (res.ok) setDone(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className={cn("w-full sm:w-auto", className)}
      disabled={loading || done}
      onClick={handleClick}
    >
      <Heart className={cn("mr-2 h-4 w-4", done && "fill-red-400 text-red-500")} />
      {done ? "已标记感兴趣" : loading ? "提交中…" : "感兴趣"}
    </Button>
  );
}
