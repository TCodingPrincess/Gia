function trimTrailingZeros(s: string): string {
  return s.replace(/,00$/, "").replace(/(,\d)0$/, "$1");
}

function formatDecimalVN(value: number, maxFractionDigits = 2): string {
  return value.toLocaleString("vi-VN", {
    maximumFractionDigits: maxFractionDigits,
    minimumFractionDigits: 0,
  });
}

/** 1234567 -> "1,23 tr" ; 987 -> "987" ; 2_500_000_000 -> "2,5 tỷ" */
export function formatCompactVN(value: number): string {
  if (!Number.isFinite(value)) return "-";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}${trimTrailingZeros(formatDecimalVN(abs / 1_000_000_000))} tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${trimTrailingZeros(formatDecimalVN(abs / 1_000_000))} tr`;
  }
  if (abs >= 1_000) {
    return `${sign}${trimTrailingZeros(formatDecimalVN(abs / 1_000))} nghìn`;
  }
  return `${sign}${formatDecimalVN(abs)}`;
}

/** Full grouped VND value, e.g. "11.367.984 ₫" */
export function formatVND(value: number): string {
  if (!Number.isFinite(value)) return "-";
  return `${formatDecimalVN(Math.round(value), 0)} ₫`;
}

/** Full grouped number, no unit */
export function formatNumberVN(value: number, maxFractionDigits = 0): string {
  if (!Number.isFinite(value)) return "-";
  return formatDecimalVN(value, maxFractionDigits);
}

/** fraction 0..1 -> "9,4%" */
export function formatPercent(fraction: number, fractionDigits = 1): string {
  if (!Number.isFinite(fraction)) return "-";
  return `${(fraction * 100).toLocaleString("vi-VN", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: 0,
  })}%`;
}

export function formatDateTimeVN(iso: string | null | undefined): string {
  if (!iso) return "--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
