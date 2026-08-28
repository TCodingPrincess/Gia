"use client";

import { useEffect, useRef, useState } from "react";
import type { DashboardData } from "@/lib/types";

const POLL_INTERVAL_MS = 7_000;

export function useDashboardData(initial: DashboardData) {
  const [data, setData] = useState<DashboardData>(initial);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const res = await fetch("/api/dashboard-data", { cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setError("Không lấy được dữ liệu mới nhất.");
          return;
        }
        const json = (await res.json()) as DashboardData;
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Mất kết nối tới máy chủ.");
      } finally {
        inFlight.current = false;
      }
    }

    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return { data, error };
}
