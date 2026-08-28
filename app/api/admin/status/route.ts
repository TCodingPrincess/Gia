import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { getSession } from "@/lib/session";
import { getSyncLog } from "@/lib/syncLog";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  }

  return NextResponse.json({
    driveConfigured: config.isDriveConfigured,
    hasDriveFileId: Boolean(config.driveFileId),
    hasServiceAccount: Boolean(config.serviceAccount),
    writableFilesystem: config.isWritableFilesystem,
    aiProvider: config.anthropicApiKey ? "anthropic" : config.openaiApiKey ? "openai" : null,
    log: getSyncLog(),
  });
}
