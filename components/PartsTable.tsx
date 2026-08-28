"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { formatCompactVN, formatNumberVN, formatVND } from "@/lib/format";
import type { PartRecord } from "@/lib/types";

type SortKey = "name" | "material" | "machine" | "annualVolume" | "unitPrice" | "totalCost";

export function PartsTable({ parts }: { parts: PartRecord[] }) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>("totalCost");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const withTotal = parts
      .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
      .map((p) => ({ ...p, totalCost: p.unitPrice * p.annualVolume }));
    withTotal.sort((a, b) => {
      const va = sortKey === "totalCost" ? a.totalCost : a[sortKey];
      const vb = sortKey === "totalCost" ? b.totalCost : b[sortKey];
      if (typeof va === "string" && typeof vb === "string") {
        return va.localeCompare(vb) * sortDir;
      }
      return ((va as number) - (vb as number)) * sortDir;
    });
    return withTotal;
  }, [parts, sortKey, sortDir, query]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === 1 ? -1 : 1));
    } else {
      setSortKey(key);
      setSortDir(-1);
    }
  }

  const columns: { key: SortKey; label: string }[] = [
    { key: "name", label: "Tên chi tiết" },
    { key: "material", label: "Vật liệu" },
    { key: "machine", label: "Máy ép" },
    { key: "annualVolume", label: "Sản lượng/năm" },
    { key: "unitPrice", label: "Đơn giá" },
    { key: "totalCost", label: "Tổng chi phí/năm" },
  ];

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Tìm theo tên chi tiết..."
        className="mb-3 w-full max-w-xs rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
      />
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-muted text-left text-muted-foreground">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => toggleSort(col.key)}
                  className="cursor-pointer px-4 py-2.5 font-medium whitespace-nowrap select-none hover:text-foreground"
                >
                  {col.label}
                  {sortKey === col.key && (sortDir === 1 ? " ▲" : " ▼")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr
                key={p.id}
                onDoubleClick={() => router.push(`/parts/${p.id}`)}
                title="Nhấp đúp để xem chi tiết"
                className="cursor-pointer border-b border-border/70 bg-surface transition last:border-0 hover:bg-surface-muted"
              >
                <td className="px-4 py-2.5 font-medium text-foreground">
                  {p.name}
                  {p.flags.includes("cost-mismatch") && (
                    <span
                      title="Tổng cấu phần chi phí lệch so với giá chi tiết"
                      className="ml-1.5 text-danger"
                    >
                      ⚠
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-muted-foreground">{p.material}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{p.machine}</td>
                <td className="px-4 py-2.5 tabular-nums text-muted-foreground">
                  {formatNumberVN(p.annualVolume)}
                </td>
                <td className="px-4 py-2.5 tabular-nums text-muted-foreground">
                  {formatVND(p.unitPrice)}
                </td>
                <td className="px-4 py-2.5 tabular-nums text-foreground">
                  {formatCompactVN(p.totalCost)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
