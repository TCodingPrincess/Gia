"use client";

import { useEffect, useState } from "react";

export function CodeEditorClient() {
  const [files, setFiles] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [originalContent, setOriginalContent] = useState("");
  const [status, setStatus] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/code")
      .then((r) => r.json())
      .then((json) => setFiles(json.files ?? []));
  }, []);

  async function openFile(path: string) {
    setSelected(path);
    setStatus(null);
    const res = await fetch(`/api/admin/code?path=${encodeURIComponent(path)}`);
    const json = await res.json();
    if (res.ok) {
      setContent(json.content);
      setOriginalContent(json.content);
    } else {
      setStatus({ kind: "error", text: json.error });
    }
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: selected, content }),
      });
      const json = await res.json();
      if (res.ok) {
        setOriginalContent(content);
        setStatus({ kind: "success", text: "Đã lưu." });
      } else {
        setStatus({ kind: "error", text: json.error });
      }
    } catch {
      setStatus({ kind: "error", text: "Không kết nối được máy chủ." });
    } finally {
      setSaving(false);
    }
  }

  const dirty = content !== originalContent;

  return (
    <div className="animate-fade-in space-y-4">
      <div>
        <h1 className="font-display text-2xl text-foreground">Sửa code</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Chỉ lưu được khi chạy ở máy local (ổ đĩa ghi được). Trên bản public, nút Lưu sẽ báo lỗi
          rõ ràng thay vì âm thầm mất thay đổi.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-64">
          <div className="max-h-[60vh] overflow-y-auto rounded-2xl border border-border bg-surface p-2">
            {files.map((f) => (
              <button
                key={f}
                onClick={() => openFile(f)}
                className={`block w-full truncate rounded-lg px-3 py-1.5 text-left text-sm transition ${
                  selected === f
                    ? "bg-accent-soft text-accent-strong"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </aside>

        <div className="flex-1">
          {selected ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-sm text-foreground">{selected}</p>
                <button
                  onClick={save}
                  disabled={!dirty || saving}
                  className="rounded-full bg-accent-strong px-4 py-1.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? "Đang lưu..." : "Lưu"}
                </button>
              </div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                spellCheck={false}
                className="h-[55vh] w-full resize-none rounded-2xl border border-border bg-surface p-4 font-mono text-sm text-foreground outline-none focus:border-accent"
              />
              {status && (
                <p className={status.kind === "error" ? "text-sm text-danger" : "text-sm text-success"}>
                  {status.text}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Chọn một file bên trái để xem/sửa.</p>
          )}
        </div>
      </div>
    </div>
  );
}
