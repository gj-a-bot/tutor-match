import { Siren } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmergencyCallButtonProps {
  className?: string;
}

/** 唤起系统拨号盘并预填 110，需用户手动确认呼叫 */
export function EmergencyCallButton({ className }: EmergencyCallButtonProps) {
  return (
    <div className={cn("w-full", className)}>
      <a
        href="tel:110"
        className={cn(
          "flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl",
          "bg-red-600 px-4 py-3 text-base font-semibold text-white shadow-md",
          "transition-colors hover:bg-red-700 active:bg-red-800 active:scale-[0.99]"
        )}
        aria-label="一键报警，拨打 110"
      >
        <Siren className="h-5 w-5 shrink-0" aria-hidden />
        一键报警
      </a>
      <p className="mt-2 text-center text-xs leading-relaxed text-gray-500">
        为了防止误触，唤起拨号盘后请手动点击呼叫。
      </p>
    </div>
  );
}
