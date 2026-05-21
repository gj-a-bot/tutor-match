"use client";

import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { KEFU_WECHAT_CARD_URL } from "@/lib/constants/support-assets";

interface KefuCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount?: number | null;
  onConfirmSend: () => void;
  sending?: boolean;
}

export function KefuCardDialog({
  open,
  onOpenChange,
  amount,
  onConfirmSend,
  sending,
}: KefuCardDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>发送企业微信客服名片</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-600">
          将向家长会话发送收款说明与下方名片，请家长长按识别添加客服微信。
          {amount != null && amount > 0 && (
            <span className="mt-1 block font-semibold text-[#00BE6E]">
              应付金额：¥{amount.toFixed(2)}
            </span>
          )}
        </p>
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[280px] overflow-hidden rounded-xl border bg-gray-50">
          <Image
            src={KEFU_WECHAT_CARD_URL}
            alt="优学平台企业微信客服"
            fill
            className="object-contain p-2"
            sizes="280px"
            priority
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            variant="boss"
            className="flex-1"
            disabled={sending}
            onClick={onConfirmSend}
          >
            {sending ? "发送中…" : "确认发送给家长"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
