import { JWT } from "google-auth-library";
import { config } from "./config";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.readonly";

let cachedClient: JWT | null = null;

function getClient(): JWT {
  const sa = config.serviceAccount;
  if (!sa) {
    throw new Error(
      "Chưa cấu hình GOOGLE_SERVICE_ACCOUNT_JSON — không thể kết nối Google Drive.",
    );
  }
  if (!cachedClient) {
    cachedClient = new JWT({
      email: sa.client_email,
      key: sa.private_key,
      scopes: [DRIVE_SCOPE],
    });
  }
  return cachedClient;
}

async function authedFetch(url: string): Promise<Response> {
  const client = getClient();
  const headers = await client.getRequestHeaders();
  return fetch(url, { headers, cache: "no-store" });
}

export interface DriveFileMeta {
  modifiedTime: string;
  name: string;
}

/** Cheap metadata-only call used to detect whether the file changed. */
export async function getDriveFileMetadata(): Promise<DriveFileMeta> {
  const fileId = config.driveFileId;
  if (!fileId) {
    throw new Error("Chưa cấu hình GOOGLE_DRIVE_FILE_ID.");
  }
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=modifiedTime,name`;
  const res = await authedFetch(url);
  if (!res.ok) {
    throw new Error(
      `Google Drive trả lỗi khi lấy metadata (HTTP ${res.status}): ${await safeText(res)}`,
    );
  }
  const json = (await res.json()) as DriveFileMeta;
  return json;
}

/** Downloads the full file content. */
export async function downloadDriveFile(): Promise<Buffer> {
  const fileId = config.driveFileId;
  if (!fileId) {
    throw new Error("Chưa cấu hình GOOGLE_DRIVE_FILE_ID.");
  }
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  const res = await authedFetch(url);
  if (!res.ok) {
    throw new Error(
      `Google Drive trả lỗi khi tải file (HTTP ${res.status}): ${await safeText(res)}`,
    );
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function safeText(res: Response): Promise<string> {
  try {
    return await res.text();
  } catch {
    return "(không đọc được nội dung lỗi)";
  }
}
