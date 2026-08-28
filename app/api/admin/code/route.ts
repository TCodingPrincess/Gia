import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { CodeEditorError, listEditableFiles, readEditableFile, writeEditableFile } from "@/lib/codeEditorFs";
import { getSession } from "@/lib/session";

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  }
  return null;
}

export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const path = searchParams.get("path");

  try {
    if (path) {
      const content = readEditableFile(path);
      return NextResponse.json({ path, content });
    }
    const files = await listEditableFiles();
    return NextResponse.json({ files });
  } catch (e) {
    const status = e instanceof CodeEditorError ? 400 : 500;
    return NextResponse.json({ error: (e as Error).message }, { status });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  if (!config.isWritableFilesystem) {
    return NextResponse.json(
      {
        error:
          "Không thể lưu trên bản public (ổ đĩa chỉ đọc trên máy chủ Vercel). Hãy sửa ở máy local rồi dùng git để đẩy thay đổi lên.",
      },
      { status: 409 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }
  const { path, content } = body as { path?: unknown; content?: unknown };
  if (typeof path !== "string" || typeof content !== "string") {
    return NextResponse.json({ error: "Thiếu path hoặc content." }, { status: 400 });
  }

  try {
    writeEditableFile(path, content);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const status = e instanceof CodeEditorError ? 400 : 500;
    return NextResponse.json({ error: (e as Error).message }, { status });
  }
}
