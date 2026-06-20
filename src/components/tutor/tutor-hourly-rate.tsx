import {
  formatTutorHourlyRatePrice,
  isValidHourlyRate,
} from "@/lib/tutor/hourly-rate-display";
import { cn } from "@/lib/utils";

interface TutorHourlyRateProps {
  rate: number | null | undefined;
  /** 卡片角标等小字号 */
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClass: Record<NonNullable<TutorHourlyRateProps["size"]>, string> = {
  sm: "text-sm font-semibold",
  md: "text-lg font-bold",
  lg: "text-2xl font-bold sm:text-3xl",
};

/** 大学生时薪展示：0 或未填显示「薪资面议」，不展示 ¥0 */
export function TutorHourlyRate({
  rate,
  size = "md",
  className,
}: TutorHourlyRateProps) {
  const valid = isValidHourlyRate(rate);
  const price = formatTutorHourlyRatePrice(rate);

  return (
    <span
      className={cn(
        sizeClass[size],
        valid ? "text-[#00BE6E]" : "text-gray-600",
        className
      )}
    >
      {price}
      {valid && size !== "sm" && (
        <span className="ml-0.5 text-[10px] font-normal text-gray-400 sm:text-sm">
          /时
        </span>
      )}
      {valid && size === "sm" && (
        <span className="text-[10px] font-normal text-gray-400">/时</span>
      )}
    </span>
  );
}
