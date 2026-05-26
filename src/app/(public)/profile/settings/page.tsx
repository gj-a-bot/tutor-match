"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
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
import { MobileBackLink } from "@/components/layout/mobile-top-bar";

export default function ProfileSettingsPage() {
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

  const didRefreshOnMountRef = useRef(false);

  useEffect(() => {
    if (!user?.id || authLoading || didRefreshOnMountRef.current) return;
    didRefreshOnMountRef.current = true;
    void refreshProfile();
  }, [user?.id, authLoading, refreshProfile]);

  useEffect(() => {
    if (!profile) return;
    setForm({
      display_name: profile.display_name || "",
      phone: profile.phone || "",
      wechat: profile.wechat || "",
      city: profile.city || "",
    });
  }, [
    profile?.id,
    profile?.display_name,
    profile?.phone,
    profile?.wechat,
    profile?.city,
    profile?.updated_at,
  ]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setMessage("");
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: form.display_name.trim(),
        phone: form.phone.trim() || null,
        wechat: form.wechat.trim() || null,
        city: form.city.trim() || null,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setMessage("保存成功");
    await refreshProfile();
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

  const showInitialSkeleton = authLoading || (!profile && profileLoading);

  if (showInitialSkeleton) {
    return (
      <div className="page-container max-w-lg">
        <MobileBackLink href="/profile" />
        <ProfileFormSkeleton />
      </div>
    );
  }

  if (!user) {
    return <div className="p-8 text-center text-gray-500">请先登录</div>;
  }

  if (!profile) {
    return (
      <div className="page-container max-w-lg p-8 text-center">
        <p className="text-gray-500">无法加载个人资料</p>
        <Button
          type="button"
          variant="boss"
          className="mt-4"
          onClick={() => void refreshProfile()}
        >
          重试
        </Button>
      </div>
    );
  }

  const unlocked = profile.contact_unlocked;

  return (
    <div className="page-container max-w-lg md:max-w-2xl">
      <Link
        href="/profile"
        className="mb-4 hidden items-center gap-1 text-sm text-[#00BE6E] md:inline-flex"
      >
        <ChevronLeft className="h-4 w-4" />
        返回我的
      </Link>
      <MobileBackLink href="/profile" label="返回我的" />
      <h1 className="mb-6 text-xl font-bold text-boss-dark">账号设置</h1>

      <form onSubmit={handleSave} className="card-mobile space-y-6">
        <div className="rounded-lg bg-[#E8FFF3] p-4 text-sm text-[#00A35C]">
          联系方式默认脱敏展示；与对方聊天并申请解锁后，双方可见完整信息。
        </div>

        <div className="space-y-2">
          <Label>手机号</Label>
          <Input
            value={profile.phone || "未填写"}
            disabled
            className="bg-gray-50"
          />
        </div>
        <div className="space-y-2">
          <Label>昵称</Label>
          <Input
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>所在地区</Label>
          <Select
            value={form.city || undefined}
            onValueChange={(v) => setForm({ ...form, city: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="选择地区" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {REGIONS.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="border-t pt-6">
          <h2 className="mb-4 font-semibold">联系方式</h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>手机号</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <p className="text-xs text-gray-400">
                他人看到：{maskContactField(form.phone, "phone", unlocked)}
              </p>
            </div>
            <div className="space-y-2">
              <Label>微信</Label>
              <Input
                value={form.wechat}
                onChange={(e) => setForm({ ...form, wechat: e.target.value })}
              />
              <p className="text-xs text-gray-400">
                他人看到：{maskContactField(form.wechat, "wechat", unlocked)}
              </p>
            </div>
          </div>
        </div>

        {message && <p className="text-sm text-[#00A35C]">{message}</p>}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="submit" variant="boss" disabled={saving} className="w-full sm:w-auto">
            {saving ? "保存中…" : "保存"}
          </Button>
          <Button type="button" variant="outline" onClick={handleLogout} className="w-full sm:w-auto">
            退出登录
          </Button>
        </div>
      </form>
    </div>
  );
}
