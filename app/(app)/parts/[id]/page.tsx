import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatNumberVN, formatPercent, formatVND } from "@/lib/format";
import { getDashboardData } from "@/lib/dataService";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PartDetailPage({ params }: { params: Promise<{ id: string }> }) {
  // Explicit re-check here (not just the (app) layout above it): this route is a
  // detail page reachable by direct link/double-click, exactly the kind of page
  // that's easy to forget to gate when only the top-level nav is protected.
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const data = await getDashboardData();
  const part = data.aggregates.parts.find((p) => p.id === id);
  if (!part) notFound();

  const totalCost = part.unitPrice * part.annualVolume;
  const costRows = [
    { label: "Giá nhựa", perUnit: part.cost.materialPerUnit, pct: part.cost.materialPct },
    { label: "Chi phí ép nhựa", perUnit: part.cost.injectionPerUnit, pct: part.cost.injectionPct },
    {
      label: "Khấu hao khuôn mẫu",
      perUnit: part.cost.moldDepreciationPerUnit,
      pct: part.cost.moldDepreciationPct,
    },
    { label: "Xay cuống nhựa", perUnit: part.cost.grindingPerUnit, pct: part.cost.grindingPct },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <Link href="/insights/parts" className="text-sm text-accent hover:underline">
        ← Toàn bộ linh kiện
      </Link>

      <div>
        <h1 className="font-display text-2xl text-foreground sm:text-3xl">{part.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {part.material} · Máy ép {part.machine}
          {part.flags.includes("cost-mismatch") && (
            <span className="ml-2 rounded-full bg-danger-soft px-2 py-0.5 text-xs text-danger">
              ⚠ Tổng cấu phần lệch so với giá chi tiết
            </span>
          )}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatBox label="Đơn giá" value={formatVND(part.unitPrice)} />
        <StatBox label="Sản lượng/năm" value={formatNumberVN(part.annualVolume)} />
        <StatBox label="Tổng chi phí/năm" value={formatVND(totalCost)} />
        <StatBox label="Tổng đầu tư khuôn" value={formatVND(part.moldCostTotal)} />
      </div>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-4 font-display text-lg text-foreground">Cơ cấu chi phí / sản phẩm</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="py-2 font-medium">Cấu phần</th>
              <th className="py-2 font-medium">VNĐ / sản phẩm</th>
              <th className="py-2 font-medium">Tỉ trọng</th>
            </tr>
          </thead>
          <tbody>
            {costRows.map((row) => (
              <tr key={row.label} className="border-b border-border/70 last:border-0">
                <td className="py-2 text-foreground">{row.label}</td>
                <td className="py-2 tabular-nums text-muted-foreground">{formatVND(row.perUnit)}</td>
                <td className="py-2 tabular-nums text-muted-foreground">
                  {row.pct !== null ? formatPercent(row.pct) : "--"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-4 font-display text-lg text-foreground">Thông số kỹ thuật</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
          <Spec label="Kích thước (D×R×C mm)" value={`${part.lengthMm ?? "--"} × ${part.widthMm ?? "--"} × ${part.heightMm ?? "--"}`} />
          <Spec label="Số lượng/cụm" value={String(part.quantity)} />
          <Spec label="Cycle time" value={part.cycleTimeSec ? `${part.cycleTimeSec}s` : "--"} />
          <Spec label="Chi phí khuôn (1 cavity)" value={part.moldCostPerCavity ? formatVND(part.moldCostPerCavity) : "--"} />
        </dl>
        {part.note && (
          <p className="mt-4 rounded-lg bg-surface-muted px-3 py-2 text-sm text-muted-foreground">
            Ghi chú: {part.note}
          </p>
        )}
      </section>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-4 py-3">
      <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 font-display text-xl text-foreground">{value}</p>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-foreground">{value}</dd>
    </div>
  );
}
