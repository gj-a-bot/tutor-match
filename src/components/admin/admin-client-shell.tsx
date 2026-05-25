"use client";

import type { ReactNode } from "react";
import { UnreadMessagesBoundary } from "@/components/providers/unread-messages-boundary";
import { AdminLayoutShell } from "@/components/admin/admin-layout-shell";

export function AdminClientShell({ children }: { children: ReactNode }) {
  return (
    <UnreadMessagesBoundary>
      <AdminLayoutShell>{children}</AdminLayoutShell>
    </UnreadMessagesBoundary>
  );
}
