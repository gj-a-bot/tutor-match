import { NextResponse } from "next/server";
import { fetchHomeTutors } from "@/lib/data/home-tutors";

export const revalidate = 60;

/** 首页懒加载：热门大学生列表（不阻塞首屏 SSR） */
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
