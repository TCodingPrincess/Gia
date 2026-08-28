"use client";

import { useState } from "react";

interface Message {
  role: "user" | "assistant" | "system-error";
  text: string;
}

export function ChatClient() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    const q = question.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setQuestion("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const json = await res.json();
      if (res.ok) {
        setMessages((m) => [...m, { role: "assistant", text: json.answer }]);
      } else {
        setMessages((m) => [...m, { role: "system-error", text: json.error }]);
      }
    } catch {
      setMessages((m) => [...m, { role: "system-error", text: "Không kết nối được máy chủ." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="animate-fade-in flex h-[70vh] flex-col">
      <div className="mb-4">
        <h1 className="font-display text-2xl text-foreground">Hỏi đáp AI</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Trợ lý được cấp số liệu dashboard hiện tại làm ngữ cảnh — có thể hỏi về chi phí, vật
          liệu, máy ép, linh kiện cụ thể...
        </p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto rounded-2xl border border-border bg-surface p-4">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Chưa có tin nhắn nào. Ví dụ: &quot;Chi tiết nào đang có chi phí ép nhựa cao bất
            thường?&quot;
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
              m.role === "user"
                ? "ml-auto bg-accent-strong text-white"
                : m.role === "system-error"
                  ? "bg-danger-soft text-danger"
                  : "bg-surface-muted text-foreground"
            }`}
          >
            {m.text}
          </div>
        ))}
        {loading && <p className="text-sm text-muted-foreground">Đang trả lời...</p>}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Nhập câu hỏi..."
          className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-accent"
        />
        <button
          onClick={send}
          disabled={loading || !question.trim()}
          className="rounded-xl bg-accent-strong px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          Gửi
        </button>
      </div>
    </div>
  );
}
