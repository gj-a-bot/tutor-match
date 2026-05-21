import { cn } from "@/lib/utils";
import { TUTOR_STATUS_UI } from "@/lib/platform/tutor-status";
import type { TutorCurrentStatus } from "@/types/platform";

export function TutorStatusBadge({
  status,
  className,
}: {
  status?: TutorCurrentStatus | string | null;
  className?: string;
}) {
  const key = (status ?? "available") as TutorCurrentStatus;
  const ui = TUTOR_STATUS_UI[key] ?? TUTOR_STATUS_UI.available;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        key === "available" && "bg-[#E8FFF3] text-[#00A35C]",
        key === "assigned" && "bg-amber-50 text-amber-700",
        key === "busy" && "bg-red-50 text-red-600",
        key === "offline" && "bg-gray-100 text-gray-500",
        className
      )}
    >
      <span aria-hidden>{ui.dot}</span>
      {ui.label}
    </span>
  );
}
