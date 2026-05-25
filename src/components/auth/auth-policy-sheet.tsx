"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PolicyDocumentView } from "@/components/policies/policy-document-view";
import { POLICIES } from "@/lib/policies";

export type AuthPolicySlug = "user-agreement" | "privacy-policy";

interface AuthPolicySheetProps {
  slug: AuthPolicySlug | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** 登录/注册页协议弹层（底部抽屉，可滚动阅读全文） */
export function AuthPolicySheet({ slug, open, onOpenChange }: AuthPolicySheetProps) {
  const policy = slug ? POLICIES[slug] : null;

  return (
    <Dialog open={open && Boolean(policy)} onOpenChange={onOpenChange}>
      <DialogContent
        sheet
        className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader className="shrink-0 border-b px-4 pb-3 pt-1">
          <DialogTitle className="text-base pr-6">
            {policy?.title ?? "协议"}
          </DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          {policy && <PolicyDocumentView document={policy} />}
        </div>

        <div className="shrink-0 border-t bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="boss"
            className="w-full rounded-xl"
            onClick={() => onOpenChange(false)}
          >
            我已阅读
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
