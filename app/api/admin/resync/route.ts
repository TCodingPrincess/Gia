import { NextResponse } from "next/server";
import { forceResync } from "@/lib/dataService";
import { getSession } from "@/lib/session";

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  }

  const data = await forceResync();
  return NextResponse.json(data);
}
