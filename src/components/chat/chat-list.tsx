"use client";

import { memo, useCallback } from "react";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Chat, Profile } from "@/types/database";
import { getChatDisplayName } from "@/lib/chat/chat-type";
import { Badge } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";

export interface ChatWithPeer extends Chat {
  peer?: Profile;
}

interface ChatListProps {
  chats: ChatWithPeer[];
  activeId?: string;
  currentUserId: string;
  unreadByChat?: Map<string, number>;
  onSelect: (chatId: string) => void;
}

const ChatListItem = memo(function ChatListItem({
  chat,
  active,
  name,
  chatType,
  avatarUrl,
  unreadCount,
  onSelect,
}: {
  chat: ChatWithPeer;
  active: boolean;
  name: string;
  chatType?: Chat["chat_type"];
  avatarUrl?: string | null;
  unreadCount: number;
  onSelect: (id: string) => void;
}) {
  const handleClick = useCallback(() => onSelect(chat.id), [chat.id, onSelect]);

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "flex w-full gap-3 p-4 text-left transition-colors hover:bg-gray-50 active:bg-gray-100",
        active && "bg-[#E8FFF3]"
      )}
    >
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#E8FFF3]">
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={name}
            width={44}
            height={44}
            className="object-cover"
            sizes="44px"
            loading="lazy"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[#00A35C] font-medium">
            {name.slice(0, 1)}
          </span>
        )}
      </div>
      <Box className="min-w-0 flex-1">
        <Box className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate flex items-center gap-1.5",
              unreadCount > 0 ? "font-semibold text-boss-dark" : "font-medium text-boss-dark"
            )}
          >
            {name}
            {chatType === "order" && (
              <Badge variant="outline" className="text-[10px] px-1 py-0">
                订单
              </Badge>
            )}
          </span>
          <Box className="flex shrink-0 items-center gap-1.5">
            {unreadCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-medium text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
            {chat.last_message_at && (
              <span className="text-xs text-gray-400">
                {formatDistanceToNow(new Date(chat.last_message_at), {
                  addSuffix: true,
                  locale: zhCN,
                })}
              </span>
            )}
          </Box>
        </Box>
        <p
          className={cn(
            "mt-1 truncate text-sm",
            unreadCount > 0 ? "font-medium text-gray-700" : "text-gray-500"
          )}
        >
          {chat.last_message || "暂无消息"}
        </p>
      </Box>
    </button>
  );
});

function ChatListComponent({
  chats,
  activeId,
  currentUserId,
  unreadByChat,
  onSelect,
}: ChatListProps) {
  if (chats.length === 0) {
    return (
      <Box className="flex h-full items-center justify-center p-6 text-sm text-gray-400">
        暂无会话，请通过「联系平台客服」发起撮合
      </Box>
    );
  }

  return (
    <Box className="divide-y overflow-y-auto overscroll-contain">
      {chats.map((chat) => {
        const peer =
          chat.peer ||
          (chat.parent_id === currentUserId ? chat.tutor : chat.parent);
        const name = getChatDisplayName(chat.chat_type, peer?.role, peer?.display_name);
        const unreadCount = unreadByChat?.get(chat.id) || 0;
        return (
          <ChatListItem
            key={chat.id}
            chat={chat}
            active={activeId === chat.id}
            name={name}
            chatType={chat.chat_type}
            avatarUrl={peer?.avatar_url}
            unreadCount={unreadCount}
            onSelect={onSelect}
          />
        );
      })}
    </Box>
  );
}

export const ChatList = memo(ChatListComponent);
