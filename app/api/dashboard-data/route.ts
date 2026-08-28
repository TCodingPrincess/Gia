import { NextResponse } from "next/server";
import { getDashboardData } from "@/lib/dataService";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const data = await getDashboardData();
  return NextResponse.json(data);
}
