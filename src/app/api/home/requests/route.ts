import { NextResponse } from "next/server";
import { getCachedHomeRequests } from "@/lib/data/home-requests";

export const revalidate = 60;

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
