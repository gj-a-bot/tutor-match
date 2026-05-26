"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const RATING_LABELS: Record<number, string> = {
  1: "较差",
  2: "一般",
  3: "还行",
  4: "满意",
  5: "非常满意",
};

interface StarRatingInputProps {
  value: number;
  onChange: (value: number) => void;
  size?: "md" | "lg";
  disabled?: boolean;
}

export function StarRatingInput({
  value,
  onChange,
  size = "lg",
  disabled,
}: StarRatingInputProps) {
  const starSize = size === "lg" ? "h-9 w-9" : "h-7 w-7";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled}
            aria-label={`${n} 星`}
            onClick={() => onChange(n)}
            className="rounded-full p-0.5 transition-transform active:scale-95 disabled:opacity-50"
          >
            <Star
              className={cn(
                starSize,
                n <= value
                  ? "fill-amber-400 text-amber-400"
                  : "fill-gray-200 text-gray-200"
              )}
            />
          </button>
        ))}
      </div>
      <p className="text-sm font-medium text-amber-700">
        {RATING_LABELS[value] ?? "点击星星评分"}
      </p>
    </div>
  );
}

export function StarRatingDisplay({
  rating,
  className,
}: {
  rating: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-amber-500", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            "h-3.5 w-3.5",
            n <= rating ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"
          )}
        />
      ))}
    </span>
  );
}
