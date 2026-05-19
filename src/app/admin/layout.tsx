import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Box } from "@/components/ui/box";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/");
  }

  return (
    <Box className="min-h-[calc(100vh-4rem)] bg-boss-light">
      <Box className="border-b bg-white">
        <Box className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-4 lg:px-8">
          <Link href="/admin" className="text-lg font-bold text-boss-dark">
            管理后台
          </Link>
          <nav className="flex flex-wrap gap-4 text-sm text-gray-600">
            <Link href="/admin" className="hover:text-[#00BE6E] font-medium">
              审核控制台
            </Link>
            <Link href="/admin/support" className="hover:text-[#00BE6E] font-medium text-[#00A35C]">
              客服工作台
            </Link>
            <Link href="/tutors" className="hover:text-[#00BE6E]">
              家教列表
            </Link>
            <Link href="/requests" className="hover:text-[#00BE6E]">
              需求列表
            </Link>
            <Link href="/" className="hover:text-[#00BE6E]">
              返回前台
            </Link>
          </nav>
        </Box>
      </Box>
      <Box className="mx-auto max-w-7xl px-4 py-8 lg:px-8">{children}</Box>
    </Box>
  );
}
