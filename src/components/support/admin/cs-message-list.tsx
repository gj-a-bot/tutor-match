"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Loader2 } from "lucide-react";
import type { Message } from "@/types/database";

const VIRTUAL_THRESHOLD = 60;

interface CsMessageListProps {
  messages: Message[];
  loadingOlder: boolean;
  hasOlder: boolean;
  onLoadOlder: () => void;
  renderMessage: (msg: Message, index: number) => ReactNode;
  bottomRef: React.Ref<HTMLDivElement>;
}

export function CsMessageList({
  messages,
  loadingOlder,
  hasOlder,
  onLoadOlder,
  renderMessage,
  bottomRef,
}: CsMessageListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const useVirtual = messages.length >= VIRTUAL_THRESHOLD;

  const onListScroll = useCallback(() => {
    const el = listRef.current;
    if (!el || el.scrollTop > 120) return;
    onLoadOlder();
  }, [onLoadOlder]);

  const virtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 88,
    overscan: 8,
    enabled: useVirtual,
  });

  if (!useVirtual) {
    return (
      <div
        ref={listRef}
        onScroll={onListScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3"
      >
        {(loadingOlder || hasOlder) && messages.length > 0 && (
          <LoadOlderTrigger loading={loadingOlder} onClick={onLoadOlder} />
        )}
        <div className="space-y-3">
          {messages.length === 0 && (
            <p className="py-12 text-center text-sm text-gray-400">暂无消息，发送第一条回复</p>
          )}
          {messages.map((msg, i) => (
            <div key={msg.id}>{renderMessage(msg, i)}</div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>
    );
  }

  const items = virtualizer.getVirtualItems();

  return (
    <div
      ref={listRef}
      onScroll={onListScroll}
      className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3"
    >
      {(loadingOlder || hasOlder) && messages.length > 0 && (
        <LoadOlderTrigger loading={loadingOlder} onClick={onLoadOlder} />
      )}
      <div
        style={{
          height: virtualizer.getTotalSize(),
          width: "100%",
          position: "relative",
        }}
      >
        {items.map((vi) => {
          const msg = messages[vi.index];
          if (!msg) return null;
          return (
            <div
              key={msg.id}
              data-index={vi.index}
              ref={virtualizer.measureElement}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${vi.start}px)`,
              }}
              className="pb-3"
            >
              {renderMessage(msg, vi.index)}
            </div>
          );
        })}
      </div>
      <div ref={bottomRef} />
    </div>
  );
}

function LoadOlderTrigger({
  loading,
  onClick,
}: {
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <div className="mb-2 flex justify-center">
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
      ) : (
        <button type="button" className="text-xs text-[#00BE6E]" onClick={onClick}>
          查看更多历史消息
        </button>
      )}
    </div>
  );
}
