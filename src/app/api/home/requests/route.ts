import { NextResponse } from "next/server";
import { getCachedHomeRequests } from "@/lib/data/home-requests";

export const revalidate = 60;


/** 依赖 cookies 登录态，禁止静态生成 */
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const requests = await getCachedHomeRequests();
    return NextResponse.json({ requests });
  } catch (err) {
    console.warn("GET /api/home/requests:", err);
    return NextResponse.json(
      { error: "加载失败", requests: [] },
      { status: 500 }
    );
  }
}
