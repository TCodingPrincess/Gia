import { DonutChart } from "@/components/DonutChart";
import { formatPercent, formatVND } from "@/lib/format";
import { getDashboardData } from "@/lib/dataService";

export const dynamic = "force-dynamic";

export default async function CostBreakdownInsightPage() {
  const data = await getDashboardData();
  const { costBreakdown } = data.aggregates;

  return (
    <div className="animate-fade-in space-y-6">
      <h1 className="font-display text-2xl text-foreground sm:text-3xl">Cơ cấu chi phí sản xuất</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">
        Tỉ trọng bình quân (theo sản lượng) của 4 cấu phần chi phí trên mỗi sản phẩm: giá nhựa,
        chi phí ép nhựa, khấu hao khuôn mẫu phân bổ trên sản phẩm, và chi phí xay cuống nhựa thừa.
      </p>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <DonutChart
          segments={costBreakdown.map((c) => ({
            label: c.label,
            value: c.sharePct,
            formattedValue: formatPercent(c.sharePct),
          }))}
        />
      </section>

      <section className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[500px] text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-muted text-left text-muted-foreground">
              <th className="px-4 py-2.5 font-medium">Cấu phần</th>
              <th className="px-4 py-2.5 font-medium">Chi phí TB / sản phẩm</th>
              <th className="px-4 py-2.5 font-medium">Tỉ trọng</th>
            </tr>
          </thead>
          <tbody>
            {costBreakdown.map((c) => (
              <tr key={c.key} className="border-b border-border/70 last:border-0 hover:bg-surface-muted">
                <td className="px-4 py-2.5 font-medium text-foreground">{c.label}</td>
                <td className="px-4 py-2.5 tabular-nums text-muted-foreground">
                  {formatVND(c.valuePerUnitWeightedAvg)}
                </td>
                <td className="px-4 py-2.5 tabular-nums text-foreground">{formatPercent(c.sharePct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
