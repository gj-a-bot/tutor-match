import { redirect } from "next/navigation";

/** 家长发布需求（与 /requests/new 同一页面） */
export default function ParentRequestCreatePage() {
  redirect("/requests/new");
}
