import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { ADMIN_PAGE_SIZE } from "@/lib/constants/pagination";


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const tutorPage = Math.max(1, parseInt(searchParams.get("tutorPage") || "1", 10));
  const requestPage = Math.max(1, parseInt(searchParams.get("requestPage") || "1", 10));
  const unlockPage = Math.max(1, parseInt(searchParams.get("unlockPage") || "1", 10));
  const studentIdPage = Math.max(
    1,
    parseInt(searchParams.get("studentIdPage") || "1", 10)
  );
  const orgCertPage = Math.max(
    1,
    parseInt(searchParams.get("orgCertPage") || "1", 10)
  );

  const tutorFrom = (tutorPage - 1) * ADMIN_PAGE_SIZE;
  const requestFrom = (requestPage - 1) * ADMIN_PAGE_SIZE;
  const unlockFrom = (unlockPage - 1) * ADMIN_PAGE_SIZE;
  const studentIdFrom = (studentIdPage - 1) * ADMIN_PAGE_SIZE;
  const orgCertFrom = (orgCertPage - 1) * ADMIN_PAGE_SIZE;

  const admin = createAdminClient();

  const [
    { count: tutorCount },
    { count: requestCount },
    { count: userCount },
    { count: unlockCount },
    { count: pendingStudentIdCount },
    { count: pendingOrgCertCount },
    { data: tutors },
    { data: requests },
    { data: unlocks },
    { data: pendingStudentIds },
    { data: pendingOrgCerts },
  ] = await Promise.all([
    admin.from("tutor_profiles").select("*", { count: "exact", head: true }),
    admin.from("parent_requests").select("*", { count: "exact", head: true }),
    admin.from("profiles").select("*", { count: "exact", head: true }),
    admin
      .from("unlock_requests")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    admin
      .from("tutor_profiles")
      .select("*", { count: "exact", head: true })
      .not("student_id_url", "is", null)
      .eq("school_verified", false),
    admin
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("org_cert_status", "pending"),
    admin
      .from("tutor_profiles")
      .select("id,name,school,subjects,hourly_rate,status,created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .range(tutorFrom, tutorFrom + ADMIN_PAGE_SIZE - 1),
    admin
      .from("parent_requests")
      .select("id,subject,grade,region,description,status,created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .range(requestFrom, requestFrom + ADMIN_PAGE_SIZE - 1),
    admin
      .from("unlock_requests")
      .select("id,chat_id,status,created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .range(unlockFrom, unlockFrom + ADMIN_PAGE_SIZE - 1),
    admin
      .from("tutor_profiles")
      .select("id,name,school,subjects,hourly_rate,status,created_at,student_id_url,student_id_number,school_verified")
      .not("student_id_url", "is", null)
      .eq("school_verified", false)
      .order("created_at", { ascending: false })
      .range(studentIdFrom, studentIdFrom + ADMIN_PAGE_SIZE - 1),
    admin
      .from("profiles")
      .select(
        "id,display_name,phone,org_name,org_cert_status,org_cert_submitted_at,created_at"
      )
      .eq("org_cert_status", "pending")
      .order("org_cert_submitted_at", { ascending: true })
      .range(orgCertFrom, orgCertFrom + ADMIN_PAGE_SIZE - 1),
  ]);

  return NextResponse.json({
    stats: {
      tutors: tutorCount || 0,
      requests: requestCount || 0,
      users: userCount || 0,
      unlocks: unlockCount || 0,
      pendingStudentIds: pendingStudentIdCount || 0,
      pendingOrgCerts: pendingOrgCertCount || 0,
    },
    pendingTutors: tutors || [],
    pendingRequests: requests || [],
    unlockList: unlocks || [],
    pendingStudentVerifications: pendingStudentIds || [],
    pendingOrgCertifications: pendingOrgCerts || [],
  });
}
