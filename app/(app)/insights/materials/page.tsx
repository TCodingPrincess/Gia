import { BarChart } from "@/components/BarChart";
import { formatCompactVN, formatNumberVN, formatPercent, formatVND } from "@/lib/format";
import { getDashboardData } from "@/lib/dataService";

export const dynamic = "force-dynamic";

export default async function MaterialsInsightPage() {
  const data = await getDashboardData();
  const { byMaterial } = data.aggregates;

  return (
    <div className="animate-fade-in space-y-6">
      <h1 className="font-display text-2xl text-foreground sm:text-3xl">Chi phí theo vật liệu</h1>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-4 font-display text-lg text-foreground">Tỉ trọng chi phí theo vật liệu</h2>
        <BarChart
          items={byMaterial.map((m) => ({
            label: m.key,
            value: m.totalAnnualCost,
            formattedValue: `${formatCompactVN(m.totalAnnualCost)} (${formatPercent(m.sharePct)})`,
          }))}
        />
      </section>

      <section className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[600px] text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-muted text-left text-muted-foreground">
              <th className="px-4 py-2.5 font-medium">Vật liệu</th>
              <th className="px-4 py-2.5 font-medium">Số chi tiết</th>
              <th className="px-4 py-2.5 font-medium">Sản lượng/năm</th>
              <th className="px-4 py-2.5 font-medium">Đơn giá TB</th>
              <th className="px-4 py-2.5 font-medium">Tổng chi phí/năm</th>
              <th className="px-4 py-2.5 font-medium">Tỉ trọng</th>
            </tr>
          </thead>
          <tbody>
            {byMaterial.map((m) => (
              <tr key={m.key} className="border-b border-border/70 last:border-0 hover:bg-surface-muted">
                <td className="px-4 py-2.5 font-medium text-foreground">{m.key}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{m.count}</td>
                <td className="px-4 py-2.5 tabular-nums text-muted-foreground">
                  {formatNumberVN(m.totalAnnualVolume)}
                </td>
                <td className="px-4 py-2.5 tabular-nums text-muted-foreground">{formatVND(m.avgUnitPrice)}</td>
                <td className="px-4 py-2.5 tabular-nums text-foreground">{formatCompactVN(m.totalAnnualCost)}</td>
                <td className="px-4 py-2.5 tabular-nums text-muted-foreground">{formatPercent(m.sharePct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
