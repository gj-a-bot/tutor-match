import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";

export function VipBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800",
        className
      )}
    >
      <Crown className="h-3 w-3" />
      VIP
    </span>
  );
}
