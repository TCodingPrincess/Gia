"use client";

import { useRouter } from "next/navigation";

export function KpiCard({
  label,
  value,
  hint,
  detailHref,
  onOpenPanel,
}: {
  label: string;
  value: string;
  hint?: string;
  detailHref: string;
  onOpenPanel: () => void;
}) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={onOpenPanel}
      onDoubleClick={() => router.push(detailHref)}
      title="Nhấp để xem nhanh — nhấp đúp để xem trang chi tiết"
      className="group flex min-w-[220px] flex-1 snap-start flex-col items-start rounded-2xl border border-border bg-surface px-5 py-4 text-left shadow-[0_1px_2px_hsl(var(--shadow-color)/0.06)] transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md sm:min-w-0"
    >
      <span className="text-xs tracking-wide text-muted-foreground uppercase">{label}</span>
      <span className="mt-2 font-display text-2xl text-foreground sm:text-[1.7rem]">{value}</span>
      {hint && <span className="mt-1 text-xs text-muted-foreground">{hint}</span>}
      <span className="mt-3 text-[11px] text-accent opacity-0 transition group-hover:opacity-100">
        Nhấp xem nhanh · Nhấp đúp xem chi tiết
      </span>
    </button>
  );
}
