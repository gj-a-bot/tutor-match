"use client";

import { AdminSupportDesk } from "@/components/support/admin-support-desk";

export default function AdminSupportPage() {
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-boss-dark sm:text-2xl">客服工作台</h1>
      <AdminSupportDesk />
    </div>
  );
}
