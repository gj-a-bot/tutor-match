import { redirect } from "next/navigation";

/** 旧路径重定向到小优 */
export default function TutorPrepRedirectPage() {
  redirect("/ai");
}
