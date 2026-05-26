import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ParentOrdersClient } from "@/components/reviews/parent-orders-client";
import { MobileBackLink } from "@/components/layout/mobile-top-bar";
import { isVipParent } from "@/lib/platform/membership";

export default async function MyOrdersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirect=/my-orders");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role,parent_membership,vip_expires_at,is_banned,ban_until")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "parent") {
    redirect("/profile");
  }

  const vip = isVipParent(profile);

  return (
    <div className="page-container mx-auto max-w-lg pb-10 md:max-w-2xl">
      <MobileBackLink href="/profile" label="返回我的" />
      <div className="mb-6">
        <h1 className="text-xl font-bold text-boss-dark">我的订单</h1>
        <p className="mt-1 text-sm text-gray-500">
          课程结束后为学习伙伴评分
        </p>
      </div>

      {!vip ? (
        <div className="rounded-2xl border bg-white p-6 text-center shadow-card">
          <p className="font-medium text-boss-dark">评价功能仅对 VIP 会员开放</p>
          <p className="mt-2 text-sm text-gray-500">
            开通会员后，可在订单完成后为大学生打分并留言
          </p>
          <Link href="/membership" className="mt-4 inline-block">
            <span className="rounded-xl bg-[#00BE6E] px-6 py-2.5 text-sm font-medium text-white">
              了解 VIP 会员
            </span>
          </Link>
        </div>
      ) : (
        <ParentOrdersClient />
      )}
    </div>
  );
}
