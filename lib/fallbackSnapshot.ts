import snapshot from "@/data/fallback-snapshot.json";
import type { ParseResult } from "./types";

export function loadFallbackSnapshot(): ParseResult {
  return snapshot as ParseResult;
}
