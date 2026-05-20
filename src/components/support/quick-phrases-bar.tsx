"use client";

import { Box } from "@/components/ui/box";

interface QuickPhrasesBarProps {
  title?: string;
  phrases: readonly string[];
  onPick: (text: string) => void;
  disabled?: boolean;
}

export function QuickPhrasesBar({
  title = "猜你想问",
  phrases,
  onPick,
  disabled,
}: QuickPhrasesBarProps) {
  if (!phrases.length) return null;

  return (
    <Box className="border-t bg-gray-50/90 px-3 py-2">
      <p className="mb-2 text-xs font-medium text-gray-500">{title}</p>
      <Box className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {phrases.map((phrase) => (
          <button
            key={phrase}
            type="button"
            disabled={disabled}
            onClick={() => onPick(phrase)}
            className="shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-700 hover:border-[#00BE6E] hover:text-[#00A35C] disabled:opacity-50"
          >
            {phrase}
          </button>
        ))}
      </Box>
    </Box>
  );
}
