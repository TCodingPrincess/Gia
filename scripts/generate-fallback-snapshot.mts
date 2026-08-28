/**
 * Regenerates data/fallback-snapshot.json from a local copy of the source workbook.
 * Used once at setup time, and again from the admin panel (local/dev only) whenever
 * you want the offline fallback to reflect a newer known-good dataset.
 *
 * Usage: node --experimental-strip-types scripts/generate-fallback-snapshot.mts <path-to-xlsx>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseModelSbsWorkbook } from "../lib/excelParser.ts";

const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Usage: generate-fallback-snapshot.mts <path-to-xlsx>");
  process.exit(1);
}

const buffer = readFileSync(inputPath);
const result = parseModelSbsWorkbook(buffer);

if (!result.ok) {
  console.error("Không thể tạo snapshot dự phòng, dữ liệu nguồn không hợp lệ:");
  console.error(result.errors.join("\n"));
  process.exit(1);
}

const outPath = resolve(import.meta.dirname, "../data/fallback-snapshot.json");
writeFileSync(outPath, JSON.stringify(result, null, 2), "utf-8");
console.log(`Đã ghi ${result.records.length} bản ghi vào ${outPath}`);
if (result.warnings.length > 0) {
  console.log("Cảnh báo:", result.warnings.join(" | "));
}
