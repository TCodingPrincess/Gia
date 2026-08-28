import { appendFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { config } from "./config";

export interface SyncLogEntry {
  time: string;
  status: "success" | "error" | "info";
  message: string;
}

const MAX_ENTRIES = 200;

// Module-level state survives for the lifetime of one serverless instance /
// one long-running dev process. On serverless this resets on cold start —
// documented as a known limitation rather than pretended away.
const g = globalThis as unknown as { __gia_sync_log__?: SyncLogEntry[] };
if (!g.__gia_sync_log__) g.__gia_sync_log__ = [];

const LOG_FILE = resolve(process.cwd(), "data", "sync.log");

export function logSync(status: SyncLogEntry["status"], message: string) {
  const entry: SyncLogEntry = { time: new Date().toISOString(), status, message };
  const list = g.__gia_sync_log__!;
  list.push(entry);
  if (list.length > MAX_ENTRIES) list.shift();

  if (config.isWritableFilesystem) {
    try {
      mkdirSync(resolve(process.cwd(), "data"), { recursive: true });
      appendFileSync(LOG_FILE, `${entry.time}\t${entry.status}\t${entry.message}\n`, "utf-8");
    } catch {
      // Best-effort only; in-memory log above is the source of truth for the UI.
    }
  }
}

export function getSyncLog(): SyncLogEntry[] {
  return [...(g.__gia_sync_log__ ?? [])].reverse();
}
