import * as XLSX from "xlsx";
import type { ParseResult, PartRecord } from "./types";

/**
 * Parses the raw per-part record sheet (default "Model SBS").
 *
 * Deliberately label-driven, not coordinate-driven: the header row is located by
 * scanning for known Vietnamese column labels, and every field is read through the
 * resulting label -> column index map. Inserting/deleting rows or columns in the
 * source workbook does not break this as long as the header text stays recognizable.
 */

const SHEET_NAME_CANDIDATES = ["Model SBS", "Thao"];

// Known header labels -> normalized keys. Matched by substring after normalization
// (lowercase, diacritics kept, whitespace/newlines collapsed) so minor header edits
// ("Dài\n(mm)" vs "Dài (mm)") still resolve.
const HEADER_ALIASES: Record<string, string[]> = {
  no: ["no."],
  name: ["tên chi tiết"],
  quantity: ["số lượng"],
  lengthMm: ["dài"],
  widthMm: ["rộng"],
  heightMm: ["cao"],
  material: ["vật liệu"],
  machine: ["máy ép"],
  cycleTimeSec: ["circle time", "cycle time"],
  annualVolume: ["sản lượng"],
  moldCostPerCavity: ["chi phí khuôn", "1 cavity"],
  moldCostTotal: ["chi phí khuôn"],
  unitPrice: ["giá chi tiết"],
  note: ["note"],
  injectionPerUnit: ["chi phí ép nhựa/sp"],
  grindingPerUnit: ["xay nhựa/sp"],
  materialPerUnit: ["giá nhựa"],
  moldDepreciationPerUnit: ["chi phí khấu hao khu"],
};

// Minimum number of distinct labels that must resolve on a row for it to count as
// the header row. Keeps us from matching a stray row that happens to contain one
// familiar word.
const MIN_HEADER_MATCHES = 6;

function normalizeHeaderText(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v)
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function cellToNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const cleaned = String(v).replace(/[^\d,.\-]/g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function cellToString(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

interface SheetGrid {
  name: string;
  rows: unknown[][];
}

function pickSheet(wb: XLSX.WorkBook): SheetGrid | null {
  const tryNames = [
    ...SHEET_NAME_CANDIDATES.filter((n) => wb.SheetNames.includes(n)),
    ...wb.SheetNames.filter((n) => !SHEET_NAME_CANDIDATES.includes(n)),
  ];
  for (const name of tryNames) {
    const ws = wb.Sheets[name];
    if (!ws) continue;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      raw: true,
      defval: null,
    });
    const headerRowIndex = findHeaderRow(rows);
    if (headerRowIndex !== -1) {
      return { name, rows };
    }
  }
  return null;
}

function findHeaderRow(rows: unknown[][]): number {
  const scanLimit = Math.min(rows.length, 15);
  let bestRow = -1;
  let bestScore = 0;
  for (let r = 0; r < scanLimit; r++) {
    const row = rows[r] ?? [];
    const normalizedCells = row.map(normalizeHeaderText);
    let score = 0;
    for (const aliases of Object.values(HEADER_ALIASES)) {
      const found = normalizedCells.some((cell) =>
        aliases.some((alias) => cell.includes(alias)),
      );
      if (found) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestRow = r;
    }
  }
  return bestScore >= MIN_HEADER_MATCHES ? bestRow : -1;
}

function buildColumnMap(headerRow: unknown[]): Map<string, number> {
  const normalizedCells = headerRow.map(normalizeHeaderText);
  const map = new Map<string, number>();
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    // For keys sharing an alias family (moldCostPerCavity / moldCostTotal both
    // contain "chi phí khuôn"), prefer the first unclaimed column, in sheet order.
    for (const alias of aliases) {
      const idx = normalizedCells.findIndex(
        (cell, i) => cell.includes(alias) && ![...map.values()].includes(i),
      );
      if (idx !== -1) {
        map.set(key, idx);
        break;
      }
    }
  }
  return map;
}

export function parseModelSbsWorkbook(buffer: Buffer | ArrayBuffer): ParseResult {
  const parsedAt = new Date().toISOString();
  const warnings: string[] = [];
  const errors: string[] = [];

  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buffer, { type: "buffer", cellDates: false });
  } catch (e) {
    return {
      ok: false,
      sourceSheet: null,
      records: [],
      warnings,
      errors: [`Không đọc được file Excel: ${(e as Error).message}`],
      parsedAt,
    };
  }

  const sheet = pickSheet(wb);
  if (!sheet) {
    return {
      ok: false,
      sourceSheet: null,
      records: [],
      warnings,
      errors: [
        `Không tìm thấy sheet dữ liệu thô hợp lệ (cần các cột như "Tên chi tiết", "Vật liệu", "Máy ép"...). Đã kiểm tra: ${wb.SheetNames.join(", ")}.`,
      ],
      parsedAt,
    };
  }

  const headerRowIndex = findHeaderRow(sheet.rows);
  const headerRow = sheet.rows[headerRowIndex] ?? [];
  const colMap = buildColumnMap(headerRow);

  const requiredKeys = ["name", "material", "machine", "unitPrice", "annualVolume"];
  const missingRequired = requiredKeys.filter((k) => !colMap.has(k));
  if (missingRequired.length > 0) {
    return {
      ok: false,
      sourceSheet: sheet.name,
      records: [],
      warnings,
      errors: [
        `Sheet "${sheet.name}" thiếu cột bắt buộc: ${missingRequired.join(", ")}. Từ chối dùng dữ liệu này.`,
      ],
      parsedAt,
    };
  }

  const records: PartRecord[] = [];
  const nameCol = colMap.get("name")!;
  const noCol = colMap.get("no");

  let consecutiveEmpty = 0;
  for (let r = headerRowIndex + 1; r < sheet.rows.length; r++) {
    const row = sheet.rows[r] ?? [];
    const name = cellToString(row[nameCol]);
    const noVal = noCol !== undefined ? cellToNumber(row[noCol]) : null;

    if (!name && noVal === null) {
      consecutiveEmpty++;
      if (consecutiveEmpty >= 2) break;
      continue;
    }
    consecutiveEmpty = 0;

    if (!name) {
      warnings.push(`Dòng ${r + 1}: thiếu tên chi tiết, bỏ qua dòng này.`);
      continue;
    }
    // Guard against a stray repeated header row leaking into the data range.
    if (normalizeHeaderText(name).includes("tên chi tiết")) {
      warnings.push(`Dòng ${r + 1}: phát hiện dòng tiêu đề lẫn trong vùng dữ liệu, bỏ qua.`);
      continue;
    }

    const flags: string[] = [];
    const get = (key: string) => (colMap.has(key) ? row[colMap.get(key)!] : null);

    const quantity = cellToNumber(get("quantity")) ?? 1;
    const annualVolume = cellToNumber(get("annualVolume"));
    const unitPrice = cellToNumber(get("unitPrice"));
    const moldCostTotal = cellToNumber(get("moldCostTotal"));
    const material = cellToString(get("material")) || "Không rõ";
    const machine = cellToString(get("machine")) || "Không rõ";

    if (annualVolume === null || annualVolume <= 0) {
      warnings.push(`Dòng ${r + 1} (${name}): sản lượng không hợp lệ (${row[colMap.get("annualVolume")!]}), bỏ qua dòng này.`);
      continue;
    }
    if (unitPrice === null || unitPrice < 0) {
      warnings.push(`Dòng ${r + 1} (${name}): giá chi tiết không hợp lệ, bỏ qua dòng này.`);
      continue;
    }

    const injectionPerUnit = cellToNumber(get("injectionPerUnit")) ?? 0;
    const grindingPerUnit = cellToNumber(get("grindingPerUnit")) ?? 0;
    const materialPerUnit = cellToNumber(get("materialPerUnit")) ?? 0;
    const moldDepreciationPerUnit = cellToNumber(get("moldDepreciationPerUnit")) ?? 0;

    const componentSum =
      injectionPerUnit + grindingPerUnit + materialPerUnit + moldDepreciationPerUnit;
    if (componentSum > 0 && unitPrice > 0) {
      const diffRatio = Math.abs(componentSum - unitPrice) / unitPrice;
      if (diffRatio > 0.05) {
        flags.push("cost-mismatch");
        warnings.push(
          `Dòng ${r + 1} (${name}): tổng 4 cấu phần chi phí (${Math.round(componentSum)}) lệch ${(diffRatio * 100).toFixed(1)}% so với "Giá chi tiết" (${Math.round(unitPrice)}).`,
        );
      }
    }

    records.push({
      id: `row-${r + 1}`,
      no: noVal,
      name,
      quantity,
      lengthMm: cellToNumber(get("lengthMm")),
      widthMm: cellToNumber(get("widthMm")),
      heightMm: cellToNumber(get("heightMm")),
      material,
      machine,
      cycleTimeSec: cellToNumber(get("cycleTimeSec")),
      annualVolume,
      moldCostPerCavity: cellToNumber(get("moldCostPerCavity")),
      moldCostTotal: moldCostTotal ?? 0,
      unitPrice,
      note: cellToString(get("note")),
      cost: {
        injectionPerUnit,
        injectionPct: unitPrice > 0 ? injectionPerUnit / unitPrice : null,
        grindingPerUnit,
        grindingPct: unitPrice > 0 ? grindingPerUnit / unitPrice : null,
        materialPerUnit,
        materialPct: unitPrice > 0 ? materialPerUnit / unitPrice : null,
        moldDepreciationPerUnit,
        moldDepreciationPct: unitPrice > 0 ? moldDepreciationPerUnit / unitPrice : null,
      },
      flags,
    });
  }

  if (records.length === 0) {
    return {
      ok: false,
      sourceSheet: sheet.name,
      records: [],
      warnings,
      errors: [`Sheet "${sheet.name}" không có dòng dữ liệu hợp lệ nào sau khi kiểm tra.`],
      parsedAt,
    };
  }

  return {
    ok: true,
    sourceSheet: sheet.name,
    records,
    warnings,
    errors,
    parsedAt,
  };
}
