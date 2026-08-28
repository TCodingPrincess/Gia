import { computeAggregates } from "./aggregate";
import { config } from "./config";
import { parseModelSbsWorkbook } from "./excelParser";
import { loadFallbackSnapshot } from "./fallbackSnapshot";
import { downloadDriveFile, getDriveFileMetadata } from "./googleDrive";
import { logSync } from "./syncLog";
import type { DashboardData, ParseResult } from "./types";

const CACHE_TTL_MS = 7_000; // re-check Drive at most every ~7s per instance

interface CacheState {
  parseResult: ParseResult | null;
  modifiedTime: string | null;
  lastCheckedAt: number;
  source: "live" | "fallback";
  inFlight: Promise<void> | null;
}

const g = globalThis as unknown as { __gia_data_cache__?: CacheState };
if (!g.__gia_data_cache__) {
  g.__gia_data_cache__ = {
    parseResult: null,
    modifiedTime: null,
    lastCheckedAt: 0,
    source: "fallback",
    inFlight: null,
  };
}
const cache = g.__gia_data_cache__!;

async function refreshFromDrive(): Promise<void> {
  if (!config.isDriveConfigured) {
    if (!cache.parseResult) {
      cache.parseResult = loadFallbackSnapshot();
      cache.source = "fallback";
      logSync("info", "Chưa cấu hình Google Drive — dùng bản dữ liệu dự phòng đóng gói sẵn.");
    }
    return;
  }

  try {
    const meta = await getDriveFileMetadata();
    if (cache.parseResult && cache.modifiedTime === meta.modifiedTime) {
      // Unchanged since last check — nothing to do.
      return;
    }

    const buffer = await downloadDriveFile();
    const result = parseModelSbsWorkbook(buffer);

    if (!result.ok) {
      logSync(
        "error",
        `Dữ liệu tải từ Google Drive không hợp lệ, giữ nguyên dữ liệu cũ: ${result.errors.join(" | ")}`,
      );
      if (!cache.parseResult) {
        cache.parseResult = loadFallbackSnapshot();
        cache.source = "fallback";
      }
      return;
    }

    cache.parseResult = result;
    cache.modifiedTime = meta.modifiedTime;
    cache.source = "live";
    logSync(
      "success",
      `Đồng bộ thành công từ Google Drive (${result.records.length} bản ghi, sheet "${result.sourceSheet}").`,
    );
  } catch (e) {
    logSync("error", `Lỗi đồng bộ Google Drive: ${(e as Error).message}`);
    if (!cache.parseResult) {
      cache.parseResult = loadFallbackSnapshot();
      cache.source = "fallback";
    }
    // Otherwise: keep serving the last good in-memory data (stale-cache).
  }
}

export async function getDashboardData(): Promise<DashboardData> {
  const now = Date.now();
  const isStale = now - cache.lastCheckedAt > CACHE_TTL_MS;

  if (isStale) {
    if (!cache.inFlight) {
      cache.inFlight = refreshFromDrive().finally(() => {
        cache.lastCheckedAt = Date.now();
        cache.inFlight = null;
      });
    }
    await cache.inFlight;
  }

  if (!cache.parseResult) {
    cache.parseResult = loadFallbackSnapshot();
    cache.source = "fallback";
  }

  const result = cache.parseResult;
  const source =
    cache.source === "live" && config.isDriveConfigured ? "live" : "fallback";

  return {
    source,
    fetchedAt: new Date(cache.lastCheckedAt || Date.now()).toISOString(),
    modifiedTime: cache.modifiedTime,
    warnings: result.warnings.concat(result.ok ? [] : result.errors),
    aggregates: computeAggregates(result.records),
  };
}

export async function forceResync(): Promise<DashboardData> {
  cache.lastCheckedAt = 0;
  cache.modifiedTime = null; // force a full re-download, not just a metadata check
  return getDashboardData();
}
