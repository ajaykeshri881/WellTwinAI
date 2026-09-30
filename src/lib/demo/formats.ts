export const DEMO_NOW = new Date("2026-09-30T06:00:00Z");

export function fmtNum(v: number, decimals = 1): string {
  return v.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtInt(v: number): string {
  return Math.round(v).toLocaleString("en-IN");
}

export function fmtPct(v: number, decimals = 1): string {
  return `${fmtNum(v, decimals)}%`;
}

export function fmtDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function fmtDateTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${fmtDate(date)} ${date.toISOString().slice(11, 16)} IST`;
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86400000);
}

export function dayLabel(offsetDays: number): string {
  return addDays(DEMO_NOW, offsetDays).toISOString().slice(5, 10);
}

export function signed(v: number, decimals = 1): string {
  return `${v >= 0 ? "+" : ""}${fmtNum(v, decimals)}`;
}
