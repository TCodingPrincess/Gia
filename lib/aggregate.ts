import type { Aggregates, CostBreakdownShare, GroupAggregate, PartRecord } from "./types";

function totalCostOf(p: PartRecord): number {
  return p.unitPrice * p.annualVolume;
}

function groupBy(
  records: PartRecord[],
  keyFn: (p: PartRecord) => string,
): GroupAggregate[] {
  const map = new Map<string, PartRecord[]>();
  for (const p of records) {
    const key = keyFn(p) || "Không rõ";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(p);
  }
  const grandTotalCost = records.reduce((s, p) => s + totalCostOf(p), 0);

  const groups: GroupAggregate[] = [];
  for (const [key, parts] of map.entries()) {
    const totalAnnualVolume = parts.reduce((s, p) => s + p.annualVolume, 0);
    const totalAnnualCost = parts.reduce((s, p) => s + totalCostOf(p), 0);
    const avgUnitPrice =
      parts.reduce((s, p) => s + p.unitPrice, 0) / (parts.length || 1);
    groups.push({
      key,
      count: parts.length,
      totalAnnualVolume,
      totalAnnualCost,
      avgUnitPrice,
      sharePct: grandTotalCost > 0 ? totalAnnualCost / grandTotalCost : 0,
    });
  }
  return groups.sort((a, b) => b.totalAnnualCost - a.totalAnnualCost);
}

function costBreakdown(records: PartRecord[]): CostBreakdownShare[] {
  const dims: { key: CostBreakdownShare["key"]; label: string; pick: (p: PartRecord) => number }[] = [
    { key: "material", label: "Giá nhựa", pick: (p) => p.cost.materialPerUnit },
    { key: "injection", label: "Ép nhựa", pick: (p) => p.cost.injectionPerUnit },
    { key: "mold", label: "Khấu hao khuôn", pick: (p) => p.cost.moldDepreciationPerUnit },
    { key: "grinding", label: "Xay cuống", pick: (p) => p.cost.grindingPerUnit },
  ];

  const weighted = dims.map((d) => {
    const weightedSum = records.reduce((s, p) => s + d.pick(p) * p.annualVolume, 0);
    return { ...d, weightedSum };
  });
  const total = weighted.reduce((s, d) => s + d.weightedSum, 0);
  const totalVolume = records.reduce((s, p) => s + p.annualVolume, 0) || 1;

  return weighted.map((d) => ({
    key: d.key,
    label: d.label,
    valuePerUnitWeightedAvg: d.weightedSum / totalVolume,
    sharePct: total > 0 ? d.weightedSum / total : 0,
  }));
}

export function computeAggregates(records: PartRecord[]): Aggregates {
  const totalParts = records.length;
  const totalAnnualVolume = records.reduce((s, p) => s + p.annualVolume, 0);
  const totalMoldInvestment = records.reduce((s, p) => s + p.moldCostTotal, 0);
  const totalAnnualCost = records.reduce((s, p) => s + totalCostOf(p), 0);
  const avgUnitPrice =
    records.reduce((s, p) => s + p.unitPrice, 0) / (totalParts || 1);

  const sortedByCost = [...records].sort((a, b) => totalCostOf(b) - totalCostOf(a));

  return {
    overview: {
      totalParts,
      totalAnnualVolume,
      totalMoldInvestment,
      totalAnnualCost,
      avgUnitPrice,
    },
    byMaterial: groupBy(records, (p) => p.material),
    byMachine: groupBy(records, (p) => p.machine),
    costBreakdown: costBreakdown(records),
    topExpensive: sortedByCost.slice(0, 5),
    topCheapest: sortedByCost.slice(-5).reverse(),
    parts: records,
  };
}
