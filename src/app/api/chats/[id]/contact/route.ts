import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { maskPhone } from "@/lib/contact-mask";

interface RouteContext {
  params: { id: string };
}


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(_request: Request, { params }: RouteContext) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { data: chat, error: chatError } = await supabase
    .from("chats")
    .select("id,parent_id,tutor_id")
    .eq("id", params.id)
    .or(`parent_id.eq.${user.id},tutor_id.eq.${user.id}`)
    .single();

  if (chatError || !chat) {
    return NextResponse.json({ error: "会话不存在" }, { status: 404 });
  }

  const peerId = chat.parent_id === user.id ? chat.tutor_id : chat.parent_id;
  const admin = createAdminClient();

  const [{ data: myProfile }, { data: peerProfile }, { data: approvedUnlock }] = await Promise.all([
    admin
      .from("profiles")
      .select("id,role")
      .eq("id", user.id)
      .single(),
    admin
      .from("profiles")
      .select("id,role,phone,city")
      .eq("id", peerId)
      .single(),
    admin
      .from("unlock_requests")
      .select("id")
      .eq("chat_id", chat.id)
      .eq("status", "approved")
      .limit(1)
      .maybeSingle(),
  ]);

  if (!myProfile || !peerProfile) {
    return NextResponse.json({ error: "用户信息不存在" }, { status: 404 });
  }

  const isTutorViewingParent = myProfile.role === "tutor" && peerProfile.role === "parent";
  const unlocked = Boolean(approvedUnlock);

  if (!isTutorViewingParent) {
    return NextResponse.json({
      phone: null,
      city: null,
      unlocked: false,
    });
  }

  return NextResponse.json({
    phone: unlocked ? peerProfile.phone : (peerProfile.phone ? maskPhone(peerProfile.phone) : null),
    city: unlocked ? peerProfile.city : peerProfile.city,
    unlocked,
  });
}
