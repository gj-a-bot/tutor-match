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
import { isRequestOpenForApplications } from "@/lib/platform/request-lifecycle";
import { recordRequestView } from "@/lib/platform/request-views";
import { canTutorAcceptMoreOrders } from "@/lib/platform/tutor-status";
import { buildAutoCoverMessage } from "@/lib/chat/build-auto-cover";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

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
      .select("id,user_id,status,lifecycle_status,assigned_tutor_user_id")
      .eq("id", requestId)
      .eq("status", "approved")
      .single();

    if (!reqRow) {
      return NextResponse.json({ error: "需求不存在或未通过审核" }, { status: 404 });
    }

    if (!isRequestOpenForApplications(reqRow.lifecycle_status)) {
      return NextResponse.json(
        { error: "该需求已匹配老师或已关闭，无法投递" },
        { status: 400 }
      );
    }

    if (reqRow.assigned_tutor_user_id) {
      return NextResponse.json({ error: "该需求已派遣学习伙伴" }, { status: 400 });
    }

    if (reqRow.user_id === user.id) {
      return NextResponse.json({ error: "不能向自己发布的需求投递" }, { status: 400 });
    }

    const { data: tutorProfile } = await supabase
      .from("tutor_profiles")
      .select(
        "id,user_id,name,school,subjects,hourly_rate,bio,experience,available_times,status,is_suspended,admin_withdrawn_at,current_status,active_order_count,max_concurrent_orders"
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

    if (!canTutorAcceptMoreOrders(tutorProfile)) {
      return NextResponse.json(
        { error: "您当前接单已满或处于忙碌状态，请完成进行中的订单后再投递" },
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

    const autoCover = buildAutoCoverMessage(tutorProfile);

    const result = await submitApplication(supabase, {
      requestId,
      tutorId: user.id,
      tutorProfileId,
      parentId: reqRow.user_id,
      coverMessage: coverMessage?.trim() || autoCover,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    await recordRequestView(supabase, requestId, user.id, { applied: true });

    return NextResponse.json({ id: result.id });
  } catch (err) {
    console.error("POST /api/applications:", err);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
