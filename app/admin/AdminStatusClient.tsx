"use client";

import { useEffect, useState } from "react";
import { formatDateTimeVN } from "@/lib/format";

interface StatusResponse {
  driveConfigured: boolean;
  hasDriveFileId: boolean;
  hasServiceAccount: boolean;
  writableFilesystem: boolean;
  aiProvider: "anthropic" | "openai" | null;
  log: { time: string; status: "success" | "error" | "info"; message: string }[];
}

export function AdminStatusClient() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [resyncing, setResyncing] = useState(false);
  const [lastResyncMsg, setLastResyncMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/status", { cache: "no-store" });
    if (res.ok) setStatus(await res.json());
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 8000);
    return () => clearInterval(interval);
  }, []);

  async function handleResync() {
    setResyncing(true);
    setLastResyncMsg(null);
    try {
      const res = await fetch("/api/admin/resync", { method: "POST" });
      const json = await res.json();
      setLastResyncMsg(
        res.ok
          ? `Đồng bộ xong lúc ${formatDateTimeVN(json.fetchedAt)} (nguồn: ${json.source}).`
          : (json.error ?? "Đồng bộ thất bại."),
      );
    } catch {
      setLastResyncMsg("Không kết nối được máy chủ.");
    } finally {
      setResyncing(false);
      load();
    }
  }

  if (!status) return <p className="text-sm text-muted-foreground">Đang tải...</p>;

  return (
    <div className="animate-fade-in space-y-6">
      <h1 className="font-display text-2xl text-foreground">Tổng quan hệ thống</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatusCard
          title="Google Drive"
          ok={status.driveConfigured}
          okText="Đã kết nối"
          notOkText={
            status.hasDriveFileId
              ? "Thiếu GOOGLE_SERVICE_ACCOUNT_JSON"
              : status.hasServiceAccount
                ? "Thiếu GOOGLE_DRIVE_FILE_ID"
                : "Chưa cấu hình — đang dùng dữ liệu dự phòng"
          }
        />
        <StatusCard
          title="Ổ đĩa"
          ok={status.writableFilesystem}
          okText="Ghi được (local/dev)"
          notOkText="Chỉ đọc (bản public) — không sửa code/snapshot được ở đây"
        />
        <StatusCard
          title="AI chat"
          ok={Boolean(status.aiProvider)}
          okText={`Đã cấu hình (${status.aiProvider})`}
          notOkText="Chưa có API key — xem trang Hỏi đáp AI"
        />
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg text-foreground">Đồng bộ dữ liệu</h2>
          <button
            onClick={handleResync}
            disabled={resyncing}
            className="rounded-full bg-accent-strong px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {resyncing ? "Đang đồng bộ..." : "Đồng bộ lại ngay"}
          </button>
        </div>
        {lastResyncMsg && <p className="text-sm text-muted-foreground">{lastResyncMsg}</p>}
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-3 font-display text-lg text-foreground">Nhật ký đồng bộ</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Lưu trong bộ nhớ của server (mất khi server khởi động lại) và ghi thêm vào file
          data/sync.log khi chạy ở máy có ổ đĩa ghi được.
        </p>
        <ul className="max-h-96 space-y-1 overflow-y-auto text-sm">
          {status.log.length === 0 && <li className="text-muted-foreground">Chưa có bản ghi nào.</li>}
          {status.log.map((entry, i) => (
            <li key={i} className="flex gap-2">
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {formatDateTimeVN(entry.time)}
              </span>
              <span
                className={
                  entry.status === "error"
                    ? "text-danger"
                    : entry.status === "success"
                      ? "text-success"
                      : "text-muted-foreground"
                }
              >
                {entry.message}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function StatusCard({
  title,
  ok,
  okText,
  notOkText,
}: {
  title: string;
  ok: boolean;
  okText: string;
  notOkText: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${ok ? "bg-success" : "bg-danger"}`} />
        <span className="font-medium text-foreground">{title}</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{ok ? okText : notOkText}</p>
    </div>
  );
}
