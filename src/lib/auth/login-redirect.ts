import { runRequest } from "@/lib/api/request";

/** 将客户端 session 同步到服务端 cookie（供 middleware 识别） */
export async function syncSessionToServer(session: {
  access_token: string;
  refresh_token: string;
}) {
  await runRequest(
    async () => {
      const res = await fetch("/api/auth/set-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        }),
        credentials: "same-origin",
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "登录状态同步失败");
      }
    },
    { timeoutMs: 10_000, retries: 1, label: "同步登录状态" }
  );
}

/** 登录成功后的安全跳转路径，避免跳回登录页造成死循环 */
export function getLoginDestination(redirect: string | null | undefined) {
  if (!redirect || !redirect.startsWith("/")) {
    return "/";
  }
  if (
    redirect.startsWith("/auth/login") ||
    redirect.startsWith("/auth/register")
  ) {
    return "/";
  }
  return redirect;
}

export type TutorLoginProfileState = {
  hasCompleteResume: boolean;
  hasStudentVerification: boolean;
};

export type OrgLoginProfileState = {
  isOrgAccount: boolean;
};

/** 学生首次登录：未完成学生证认证或简历则引导补全；机构账号进入工作台 */
export function getRoleAwareLoginDestination(
  redirect: string | null | undefined,
  role: "parent" | "tutor" | "admin",
  tutorState: TutorLoginProfileState,
  orgState?: OrgLoginProfileState
) {
  const base = getLoginDestination(redirect);

  if (role === "tutor") {
    if (!tutorState.hasStudentVerification) {
      return "/tutor/verify?required=1";
    }
    if (
      !tutorState.hasCompleteResume &&
      (base === "/" || base.startsWith("/requests"))
    ) {
      return "/tutor/edit?onboarding=1";
    }
  }

  if (role === "parent" && orgState?.isOrgAccount) {
    if (base === "/" || base.startsWith("/tutors") || base.startsWith("/ai")) {
      return "/parent";
    }
  }

  return base;
}
