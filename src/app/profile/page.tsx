"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { REGIONS } from "@/lib/constants";
import { invalidateProfileCache } from "@/lib/profile/fetch-profile";
import { teardownAllChannels } from "@/lib/supabase/realtime";
import { maskContactField } from "@/lib/contact-mask";
import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, authLoading, profileLoading, supabase, refreshProfile } = useUser();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    display_name: "",
    phone: "",
    wechat: "",
    city: "",
  });

  useEffect(() => {
    if (profile) {
      setForm({
        display_name: profile.display_name || "",
        phone: profile.phone || "",
        wechat: profile.wechat || "",
        city: profile.city || "",
      });
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: form.display_name,
        phone: form.phone || null,
        wechat: form.wechat || null,
        city: form.city || null,
      })
      .eq("id", user.id);
    setSaving(false);
    setMessage(error ? error.message : "保存成功");
    router.refresh();
  };

  const handleLogout = async () => {
    try {
      invalidateProfileCache();
      teardownAllChannels(supabase);
      await supabase.auth.signOut();
    } catch (err) {
      console.warn("logout:", err);
    }
    router.push("/auth/login");
    router.refresh();
  };

  if (authLoading) {
    return (
      <Box className="mx-auto max-w-2xl px-4 py-8 lg:px-8">
        <h1 className="text-2xl font-bold text-boss-dark mb-8">个人设置</h1>
        <ProfileFormSkeleton />
      </Box>
    );
  }

  if (!user) {
    return <Box className="p-8 text-center text-gray-500">请先登录</Box>;
  }

  if (profileLoading || !profile) {
    return (
      <Box className="mx-auto max-w-2xl px-4 py-8 lg:px-8">
        <h1 className="text-2xl font-bold text-boss-dark mb-8">个人设置</h1>
        {profileLoading ? (
          <ProfileFormSkeleton />
        ) : (
          <Box className="rounded-xl border bg-white p-6 text-center shadow-card">
            <p className="text-gray-600">暂时无法加载个人资料</p>
            <Button className="mt-4" variant="boss" type="button" onClick={() => void refreshProfile()}>
              重试
            </Button>
          </Box>
        )}
      </Box>
    );
  }

  const unlocked = profile.contact_unlocked;

  return (
    <Box className="mx-auto max-w-2xl px-4 py-8 lg:px-8">
      <h1 className="text-2xl font-bold text-boss-dark mb-8">个人设置</h1>

      <form onSubmit={handleSave} className="space-y-6 rounded-xl border bg-white p-6 shadow-card">
        <Box className="rounded-lg bg-[#E8FFF3] p-4 text-sm text-[#00A35C]">
          联系方式默认脱敏展示；与对方聊天并申请解锁后，双方可见完整信息。
        </Box>

        <Box className="space-y-2">
          <Label>邮箱</Label>
          <Input value={profile.email} disabled className="bg-gray-50" />
        </Box>
        <Box className="space-y-2">
          <Label>昵称</Label>
          <Input
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
          />
        </Box>
        <Box className="space-y-2">
          <Label>所在地区</Label>
          <Select value={form.city} onValueChange={(v) => setForm({ ...form, city: v })}>
            <SelectTrigger>
              <SelectValue placeholder="选择地区" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {REGIONS.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Box>

        <Box className="border-t pt-6">
          <h2 className="font-semibold mb-4">联系方式</h2>
          <Box className="space-y-4">
            <Box className="space-y-2">
              <Label>手机号</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="仅自己可见完整号码"
              />
              <p className="text-xs text-gray-400">
                他人看到：{maskContactField(form.phone, "phone", unlocked)}
              </p>
            </Box>
            <Box className="space-y-2">
              <Label>微信</Label>
              <Input
                value={form.wechat}
                onChange={(e) => setForm({ ...form, wechat: e.target.value })}
              />
              <p className="text-xs text-gray-400">
                他人看到：{maskContactField(form.wechat, "wechat", unlocked)}
              </p>
            </Box>
          </Box>
        </Box>

        {message && <p className="text-sm text-[#00A35C]">{message}</p>}
        <Box className="flex gap-3">
          <Button type="submit" variant="boss" disabled={saving}>
            {saving ? "保存中…" : "保存"}
          </Button>
          <Button type="button" variant="outline" onClick={handleLogout}>
            退出登录
          </Button>
        </Box>
      </form>

      {profile.role === "admin" && (
        <Box className="mt-6">
          <Button variant="boss" className="w-full" onClick={() => router.push("/admin")}>
            进入管理后台
          </Button>
        </Box>
      )}

      {profile.role === "tutor" && (
        <Box className="mt-6 space-y-3">
          <Box className="rounded-lg bg-[#E8FFF3] p-4 text-sm text-[#00A35C]">
            完善简历并等待管理员审核通过后，即可向家长需求投递。
          </Box>
          <Button variant="boss" className="w-full" onClick={() => router.push("/tutor/edit")}>
            编辑我的简历
          </Button>
          <Button variant="outline" className="w-full" onClick={() => router.push("/tutor/verify")}>
            学生认证
          </Button>
          <Button variant="outline" className="w-full" onClick={() => router.push("/requests")}>
            浏览学习需求
          </Button>
        </Box>
      )}
    </Box>
  );
}
