import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { submitApplication } from "@/lib/platform/applications";
import { containsPrivateContact, getContactViolationMessage } from "@/lib/contact-guard";
import {
  canTutorApply,
  getResumeIncompleteMessage,
  getTutorApplyBlockReason,
  getTutorApplyBlockMessage,
} from "@/lib/tutor/resume";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await request.json();
    const { requestId, tutorProfileId, coverMessage } = body as {
      requestId?: string;
      tutorProfileId?: string;
      coverMessage?: string;
    };

    if (!requestId || !tutorProfileId) {
      return NextResponse.json({ error: "参数不完整" }, { status: 400 });
    }

    if (coverMessage && containsPrivateContact(coverMessage)) {
      return NextResponse.json({ error: getContactViolationMessage() }, { status: 400 });
    }

    const { data: reqRow } = await supabase
      .from("parent_requests")
      .select("id,user_id,status")
      .eq("id", requestId)
      .eq("status", "approved")
      .single();

    if (!reqRow) {
      return NextResponse.json({ error: "需求不存在或未通过审核" }, { status: 404 });
    }

    const { data: tutorProfile } = await supabase
      .from("tutor_profiles")
      .select(
        "id,user_id,name,school,subjects,hourly_rate,bio,experience,available_times,status,is_suspended"
      )
      .eq("id", tutorProfileId)
      .eq("user_id", user.id)
      .single();

    if (!tutorProfile) {
      return NextResponse.json(
        { error: "请先填写学习伙伴简历", redirect: "/tutor/edit" },
        { status: 403 }
      );
    }

    if (!canTutorApply(tutorProfile)) {
      const reason = getTutorApplyBlockReason(tutorProfile);
      const msg =
        reason === "incomplete"
          ? getResumeIncompleteMessage(tutorProfile) ||
            getTutorApplyBlockMessage(reason)
          : getTutorApplyBlockMessage(reason);
      return NextResponse.json(
        {
          error: msg || "暂不可投递",
          redirect: reason === "incomplete" || reason === "no_profile" ? "/tutor/edit" : undefined,
          blockReason: reason,
        },
        { status: 403 }
      );
    }

    const result = await submitApplication(supabase, {
      requestId,
      tutorId: user.id,
      tutorProfileId,
      parentId: reqRow.user_id,
      coverMessage,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ id: result.id });
  } catch (err) {
    console.error("POST /api/applications:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
