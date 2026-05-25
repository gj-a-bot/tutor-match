"use client";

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
    <div className="shrink-0 border-t bg-gray-50/95 px-3 py-2">
      <p className="mb-1.5 text-xs font-medium text-gray-500">{title}</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide snap-x snap-mandatory touch-pan-x">
        {phrases.map((phrase) => (
          <button
            key={phrase}
            type="button"
            disabled={disabled}
            onClick={() => {
              if (disabled) return;
              onPick(phrase);
            }}
            className="shrink-0 snap-start rounded-full border border-gray-200 bg-white px-3.5 py-2 text-xs text-gray-700 shadow-sm active:scale-[0.98] active:bg-[#E8FFF3] disabled:opacity-50"
          >
            {phrase}
          </button>
        ))}
      </div>
    </div>
  );
}
