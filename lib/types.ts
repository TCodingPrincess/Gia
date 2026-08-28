export interface PartRecord {
  id: string;
  no: number | null;
  name: string;
  quantity: number;
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  material: string;
  machine: string;
  cycleTimeSec: number | null;
  annualVolume: number;
  moldCostPerCavity: number | null;
  moldCostTotal: number;
  unitPrice: number;
  note: string;
  cost: {
    injectionPerUnit: number;
    injectionPct: number | null;
    grindingPerUnit: number;
    grindingPct: number | null;
    materialPerUnit: number;
    materialPct: number | null;
    moldDepreciationPerUnit: number;
    moldDepreciationPct: number | null;
  };
  flags: string[];
}

export interface GroupAggregate {
  key: string;
  count: number;
  totalAnnualVolume: number;
  totalAnnualCost: number;
  avgUnitPrice: number;
  sharePct: number;
}

export interface CostBreakdownShare {
  label: string;
  key: "injection" | "mold" | "grinding" | "material";
  valuePerUnitWeightedAvg: number;
  sharePct: number;
}

export interface Aggregates {
  overview: {
    totalParts: number;
    totalAnnualVolume: number;
    totalMoldInvestment: number;
    totalAnnualCost: number;
    avgUnitPrice: number;
  };
  byMaterial: GroupAggregate[];
  byMachine: GroupAggregate[];
  costBreakdown: CostBreakdownShare[];
  topExpensive: PartRecord[];
  topCheapest: PartRecord[];
  parts: PartRecord[];
}

export interface ParseResult {
  ok: boolean;
  sourceSheet: string | null;
  records: PartRecord[];
  warnings: string[];
  errors: string[];
  parsedAt: string;
}

export type DataSource = "live" | "fallback" | "stale-cache";

export interface DashboardData {
  source: DataSource;
  fetchedAt: string;
  modifiedTime: string | null;
  warnings: string[];
  aggregates: Aggregates;
}

export type UserRole = "admin" | "viewer";

export interface SessionPayload {
  role: UserRole;
  [key: string]: unknown;
}
