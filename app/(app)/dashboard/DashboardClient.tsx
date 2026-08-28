"use client";

import Link from "next/link";
import { useState } from "react";
import { BarChart } from "@/components/BarChart";
import { DonutChart } from "@/components/DonutChart";
import { FallbackBanner } from "@/components/FallbackBanner";
import { KpiCard } from "@/components/KpiCard";
import { PartsTable } from "@/components/PartsTable";
import { SlideOverPanel } from "@/components/SlideOverPanel";
import { useDashboardData } from "@/components/useDashboardData";
import { formatCompactVN, formatDateTimeVN, formatNumberVN, formatPercent, formatVND } from "@/lib/format";
import type { DashboardData } from "@/lib/types";

type PanelKey = "parts" | "volume" | "mold" | "cost" | "price" | null;

export function DashboardClient({ initial }: { initial: DashboardData }) {
  const { data, error } = useDashboardData(initial);
  const [panel, setPanel] = useState<PanelKey>(null);
  const { overview, byMaterial, byMachine, costBreakdown, topExpensive, topCheapest, parts } =
    data.aggregates;

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-foreground sm:text-3xl">Tổng quan chi phí sản xuất</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Cập nhật lúc {formatDateTimeVN(data.fetchedAt)} · nguồn: {data.source === "live" ? "Google Drive (trực tiếp)" : "dữ liệu dự phòng"}
          </p>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>

      <FallbackBanner source={data.source} fetchedAt={data.fetchedAt} warnings={data.warnings} />

      <div className="no-scrollbar mb-8 flex snap-x gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Tổng số chi tiết"
          value={formatNumberVN(overview.totalParts)}
          hint="linh kiện đang theo dõi"
          detailHref="/insights/parts"
          onOpenPanel={() => setPanel("parts")}
        />
        <KpiCard
          label="Tổng sản lượng/năm"
          value={formatCompactVN(overview.totalAnnualVolume)}
          hint="sản phẩm/năm"
          detailHref="/insights/parts"
          onOpenPanel={() => setPanel("volume")}
        />
        <KpiCard
          label="Tổng đầu tư khuôn mẫu"
          value={formatCompactVN(overview.totalMoldInvestment)}
          hint="VNĐ"
          detailHref="/insights/parts"
          onOpenPanel={() => setPanel("mold")}
        />
        <KpiCard
          label="Chi phí sản xuất/năm"
          value={formatCompactVN(overview.totalAnnualCost)}
          hint="VNĐ, ước tính"
          detailHref="/insights/cost-breakdown"
          onOpenPanel={() => setPanel("cost")}
        />
        <KpiCard
          label="Đơn giá trung bình"
          value={formatVND(overview.avgUnitPrice)}
          hint="mỗi chi tiết"
          detailHref="/insights/materials"
          onOpenPanel={() => setPanel("price")}
        />
      </div>

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg text-foreground">Cơ cấu chi phí / sản phẩm</h2>
          </div>
          <DonutChart
            segments={costBreakdown.map((c) => ({
              label: c.label,
              value: c.sharePct,
              formattedValue: formatPercent(c.sharePct),
            }))}
          />
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg text-foreground">Theo vật liệu</h2>
            <Link href="/insights/materials" className="text-sm text-accent hover:underline">
              Xem chi tiết →
            </Link>
          </div>
          <BarChart
            items={byMaterial.map((m) => ({
              label: m.key,
              value: m.totalAnnualCost,
              formattedValue: formatCompactVN(m.totalAnnualCost),
              sublabel: `${m.count} chi tiết`,
            }))}
          />
        </section>
      </div>

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg text-foreground">Theo máy ép</h2>
            <Link href="/insights/machines" className="text-sm text-accent hover:underline">
              Xem chi tiết →
            </Link>
          </div>
          <BarChart
            items={byMachine.map((m) => ({
              label: m.key,
              value: m.totalAnnualCost,
              formattedValue: formatCompactVN(m.totalAnnualCost),
              sublabel: `${m.count} chi tiết`,
            }))}
          />
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-4 font-display text-lg text-foreground">Đắt nhất / Rẻ nhất</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">Top 5 đơn giá cao nhất</p>
              <ol className="space-y-1.5 text-sm">
                {topExpensive.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <Link href={`/parts/${p.id}`} className="truncate text-foreground hover:text-accent">
                      {p.name}
                    </Link>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{formatVND(p.unitPrice)}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <p className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">Top 5 đơn giá thấp nhất</p>
              <ol className="space-y-1.5 text-sm">
                {topCheapest.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <Link href={`/parts/${p.id}`} className="truncate text-foreground hover:text-accent">
                      {p.name}
                    </Link>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{formatVND(p.unitPrice)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </div>

      <section>
        <h2 className="mb-4 font-display text-lg text-foreground">Toàn bộ linh kiện</h2>
        <PartsTable parts={parts} />
      </section>

      <SlideOverPanel open={panel === "parts"} onClose={() => setPanel(null)} title="Số lượng chi tiết theo nhóm">
        <div className="space-y-4">
          <BarChart
            items={byMaterial.map((m) => ({
              label: m.key,
              value: m.count,
              formattedValue: `${m.count} chi tiết`,
            }))}
          />
        </div>
      </SlideOverPanel>

      <SlideOverPanel open={panel === "volume"} onClose={() => setPanel(null)} title="Sản lượng theo máy ép">
        <BarChart
          items={byMachine.map((m) => ({
            label: m.key,
            value: m.totalAnnualVolume,
            formattedValue: formatCompactVN(m.totalAnnualVolume),
          }))}
        />
      </SlideOverPanel>

      <SlideOverPanel open={panel === "mold"} onClose={() => setPanel(null)} title="Đầu tư khuôn mẫu theo chi tiết">
        <ol className="space-y-2 text-sm">
          {[...parts]
            .sort((a, b) => b.moldCostTotal - a.moldCostTotal)
            .slice(0, 10)
            .map((p) => (
              <li key={p.id} className="flex justify-between gap-2">
                <span className="truncate text-foreground">{p.name}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {formatCompactVN(p.moldCostTotal)}
                </span>
              </li>
            ))}
        </ol>
      </SlideOverPanel>

      <SlideOverPanel open={panel === "cost"} onClose={() => setPanel(null)} title="Cơ cấu chi phí sản xuất">
        <DonutChart
          segments={costBreakdown.map((c) => ({
            label: c.label,
            value: c.sharePct,
            formattedValue: formatPercent(c.sharePct),
          }))}
        />
      </SlideOverPanel>

      <SlideOverPanel open={panel === "price"} onClose={() => setPanel(null)} title="Đơn giá trung bình theo vật liệu">
        <BarChart
          items={byMaterial.map((m) => ({
            label: m.key,
            value: m.avgUnitPrice,
            formattedValue: formatVND(m.avgUnitPrice),
          }))}
        />
      </SlideOverPanel>
    </div>
  );
}
