import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { getDashboardData } from "@/lib/dataService";
import { getSession } from "@/lib/session";

function buildContextSummary(data: Awaited<ReturnType<typeof getDashboardData>>): string {
  const { overview, byMaterial, byMachine, topExpensive } = data.aggregates;
  return [
    `Nguồn dữ liệu: ${data.source === "live" ? "trực tiếp từ Google Drive" : "bản dự phòng"} (cập nhật lúc ${data.fetchedAt}).`,
    `Tổng số chi tiết: ${overview.totalParts}. Tổng sản lượng/năm: ${overview.totalAnnualVolume}. Tổng đầu tư khuôn: ${overview.totalMoldInvestment}đ. Đơn giá TB: ${Math.round(overview.avgUnitPrice)}đ.`,
    `Theo vật liệu: ${byMaterial.map((m) => `${m.key} (${m.count} chi tiết, ${(m.sharePct * 100).toFixed(1)}% chi phí)`).join(", ")}.`,
    `Theo máy ép: ${byMachine.map((m) => `${m.key} (${m.count} chi tiết)`).join(", ")}.`,
    `Top chi tiết chi phí cao nhất: ${topExpensive.map((p) => `${p.name} (${Math.round(p.unitPrice)}đ/sp)`).join("; ")}.`,
  ].join("\n");
}

async function askAnthropic(apiKey: string, systemContext: string, question: string) {
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      system: `Bạn là trợ lý phân tích dữ liệu cho dashboard chi phí sản xuất linh kiện nhựa. Trả lời bằng tiếng Việt, ngắn gọn, dựa trên dữ liệu sau:\n${systemContext}`,
      messages: [{ role: "user", content: question }],
    }),
  });
  if (!res.ok) {
    throw new Error(`Anthropic API lỗi (HTTP ${res.status}): ${await res.text()}`);
  }
  const json = await res.json();
  return json.content?.[0]?.text ?? "(không có phản hồi)";
}

async function askOpenAI(apiKey: string, systemContext: string, question: string) {
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content: `Bạn là trợ lý phân tích dữ liệu cho dashboard chi phí sản xuất linh kiện nhựa. Trả lời bằng tiếng Việt, ngắn gọn, dựa trên dữ liệu sau:\n${systemContext}`,
        },
        { role: "user", content: question },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenAI API lỗi (HTTP ${res.status}): ${await res.text()}`);
  }
  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? "(không có phản hồi)";
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Không có quyền." }, { status: 403 });
  }

  const anthropicKey = config.anthropicApiKey;
  const openaiKey = config.openaiApiKey;
  if (!anthropicKey && !openaiKey) {
    return NextResponse.json(
      {
        error:
          "Chưa cấu hình API key cho AI. Thêm ANTHROPIC_API_KEY hoặc OPENAI_API_KEY vào file .env.local (không commit lên git), sau đó khởi động lại server.",
      },
      { status: 501 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }
  const question = (body as { question?: unknown })?.question;
  if (typeof question !== "string" || !question.trim()) {
    return NextResponse.json({ error: "Vui lòng nhập câu hỏi." }, { status: 400 });
  }

  try {
    const data = await getDashboardData();
    const contextSummary = buildContextSummary(data);
    const answer = anthropicKey
      ? await askAnthropic(anthropicKey, contextSummary, question)
      : await askOpenAI(openaiKey as string, contextSummary, question);
    return NextResponse.json({ answer });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
