import { redirect } from "next/navigation";

/** 大学生简历编辑（与 /tutor/edit 同一页面） */
export default function TutorProfileEditPage() {
  redirect("/tutor/edit");
}
