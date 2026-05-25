"use client";

import { memo } from "react";
import type { Message } from "@/types/database";
import { WechatMessageRow } from "@/components/chat/wechat-message-row";
import type { ChatParticipantInfo } from "@/lib/chat/chat-participant";

interface MessageBubbleProps {
  msg: Message;
  isMine: boolean;
  sender: ChatParticipantInfo;
}

function MessageBubbleComponent({ msg, isMine, sender }: MessageBubbleProps) {
  return <WechatMessageRow msg={msg} isMine={isMine} sender={sender} />;
}

export const MessageBubble = memo(MessageBubbleComponent, (prev, next) => {
  return (
    prev.msg.id === next.msg.id &&
    prev.isMine === next.isMine &&
    prev.sender.userId === next.sender.userId
  );
});
