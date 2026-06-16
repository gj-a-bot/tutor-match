import { NextResponse } from "next/server";
import { fetchHomeTutors } from "@/lib/data/home-tutors";

export const revalidate = 60;

/** 首页懒加载：热门大学生列表（不阻塞首屏 SSR） */

/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const { tutors, registeredTutorCount } = await fetchHomeTutors();
    return NextResponse.json({ tutors, registeredTutorCount });
  } catch (err) {
    console.warn("GET /api/home/tutors:", err);
    return NextResponse.json(
      { tutors: [], registeredTutorCount: 0, error: "加载失败" },
      { status: 500 }
    );
  }
}
