"use client";

import { Megaphone } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export interface PendingAnnouncement {
  id: string;
  title: string;
  content: string;
  published_at: string;
  expires_at: string;
}

interface AnnouncementDialogProps {
  announcement: PendingAnnouncement | null;
  acknowledging: boolean;
  onAcknowledge: () => void;
}

/** 平台公告弹窗：须手动确认，不可点遮罩或 Esc 关闭 */
export function AnnouncementDialog({
  announcement,
  acknowledging,
  onAcknowledge,
}: AnnouncementDialogProps) {
  const open = Boolean(announcement);

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        hideClose
        className="max-w-md sm:max-w-lg"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        {announcement && (
          <>
            <DialogHeader>
              <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#E8FFF3]">
                <Megaphone className="h-5 w-5 text-[#00BE6E]" />
              </div>
              <DialogTitle className="text-left pr-0">
                {announcement.title}
              </DialogTitle>
            </DialogHeader>
            <div className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
              {announcement.content}
            </div>
            <p className="text-xs text-gray-400">
              发布于{" "}
              {new Date(announcement.published_at).toLocaleDateString("zh-CN")}
            </p>
            <Button
              variant="boss"
              className="w-full h-11"
              disabled={acknowledging}
              onClick={onAcknowledge}
            >
              {acknowledging ? "提交中…" : "确认收到"}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
