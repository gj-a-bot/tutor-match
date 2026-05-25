import { cn } from "@/lib/utils";
import { REQUEST_LIFECYCLE_UI } from "@/lib/platform/request-lifecycle";
import type { RequestLifecycleStatus } from "@/types/platform";

export function RequestLifecycleBadge({
  lifecycle,
  className,
  compact,
}: {
  lifecycle?: RequestLifecycleStatus | string | null;
  className?: string;
  /** 移动端仅显示短文案+圆点 */
  compact?: boolean;
}) {
  const key = (lifecycle ?? "open") as RequestLifecycleStatus;
  const ui = REQUEST_LIFECYCLE_UI[key] ?? REQUEST_LIFECYCLE_UI.open;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-tight sm:text-xs",
        ui.className,
        className
      )}
    >
      <span aria-hidden className="text-[10px] sm:text-xs">
        {ui.dot}
      </span>
      <span>{compact ? ui.short : ui.short}</span>
    </span>
  );
}
