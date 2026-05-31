import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** GET: 列出当前用户的 AI 对话会话 */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const { data: sessions, error } = await supabase
      .from("ai_chat_sessions")
      .select("id, subject, grade, title, message_count, total_tokens, last_message_at, created_at")
      .eq("user_id", user.id)
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ sessions: sessions ?? [] });
  } catch (err) {
    console.error("GET /api/ai/chat/sessions:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

/** POST: 创建新的 AI 对话会话 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    // 检查用户角色
    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role, display_name")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "账号信息加载失败" }, { status: 400 });
    }
    if (profile.role === "tutor") {
      return NextResponse.json(
        { error: "学习伙伴功能仅面向学生/家长" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { subject, grade, title } = body as {
      subject?: string;
      grade?: string;
      title?: string;
    };

    if (!subject) {
      return NextResponse.json({ error: "请选择学科" }, { status: 400 });
    }

    const { data: session, error } = await supabase
      .from("ai_chat_sessions")
      .insert({
        user_id: user.id,
        subject,
        grade: grade ?? null,
        title: title ?? `${subject}答疑`,
      })
      .select("id, subject, grade, title, message_count, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ session });
  } catch (err) {
    console.error("POST /api/ai/chat/sessions:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
