import { formatDateTimeVN } from "@/lib/format";
import type { DataSource } from "@/lib/types";

export function FallbackBanner({
  source,
  fetchedAt,
  warnings,
}: {
  source: DataSource;
  fetchedAt: string;
  warnings: string[];
}) {
  if (source === "live" && warnings.length === 0) return null;

  return (
    <div className="mb-6 space-y-2">
      {source !== "live" && (
        <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
          <span className="mt-0.5 shrink-0 rounded-full bg-danger px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white">
            FALLBACK
          </span>
          <p>
            Không lấy được dữ liệu trực tiếp — đang hiển thị bản dữ liệu dự phòng đã lưu sẵn.
            Cập nhật gần nhất: {formatDateTimeVN(fetchedAt)}.
          </p>
        </div>
      )}
      {warnings.length > 0 && (
        <details className="rounded-xl border border-accent/30 bg-accent-soft/60 px-4 py-3 text-sm text-accent-strong">
          <summary className="cursor-pointer font-medium">
            Có {warnings.length} cảnh báo về chất lượng dữ liệu
          </summary>
          <ul className="mt-2 list-inside list-disc space-y-1 text-accent-strong/90">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
