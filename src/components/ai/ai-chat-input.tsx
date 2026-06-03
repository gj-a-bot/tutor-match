"use client";

import { useState, useRef, useEffect, memo } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

interface AiChatInputProps {
  onSend: (content: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export const AiChatInput = memo(function AiChatInput({
  onSend,
  disabled,
  placeholder = "输入你的问题…",
}: AiChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 自动调整高度
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }
  }, [value]);

  const handleSend = () => {
    if (!value.trim() || disabled) return;
    onSend(value.trim());
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-gray-100 bg-white px-3 py-2 safe-area-pb">
      <div className="flex items-end gap-2 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-2 focus-within:border-[#00BE6E]/50 focus-within:ring-1 focus-within:ring-[#00BE6E]/20">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className={cn(
            "flex-1 resize-none bg-transparent text-sm leading-relaxed text-gray-800 outline-none placeholder:text-gray-400",
            disabled && "opacity-50"
          )}
        />
        <button
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all touch-manipulation",
            value.trim() && !disabled
              ? "bg-[#00BE6E] text-white hover:bg-[#00A35C] active:scale-95"
              : "bg-gray-200 text-gray-400"
          )}
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
});
