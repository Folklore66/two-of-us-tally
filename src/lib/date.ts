const SHANGHAI_TZ = "Asia/Shanghai";

/** Returns current YYYY-MM-DD in Asia/Shanghai timezone. */
export function getTodayShanghai(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SHANGHAI_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

/** Returns current HH:mm in Asia/Shanghai timezone. */
export function getNowTimeShanghai(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: SHANGHAI_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const h = parts.find((p) => p.type === "hour")?.value ?? "12";
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${h === "24" ? "00" : h}:${m}`;
}

/** Shifts a YYYY-MM-DD string by deltaDays using UTC calendar arithmetic (no DST shift). */
export function shiftDate(ymd: string, deltaDays: number): string {
  const [yStr, mStr, dStr] = ymd.split("-");
  const dt = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr) + deltaDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

/** Formats YYYY-MM-DD as "11月30日 周一" and optional relative label. */
export function formatDateZh(ymd: string, todayYmd: string = getTodayShanghai()): {
  main: string;
  weekday: string;
  badge: string | null;
} {
  const [yStr, mStr, dStr] = ymd.split("-");
  const dt = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr)));
  const weekday = WEEKDAYS[dt.getUTCDay()] ?? "";
  const m = Number(mStr);
  const d = Number(dStr);
  let badge: string | null = null;
  if (ymd === todayYmd) badge = "今天";
  else if (ymd === shiftDate(todayYmd, -1)) badge = "昨天";
  else if (ymd === shiftDate(todayYmd, 1)) badge = "明天";
  return { main: `${m}月${d}日`, weekday, badge };
}

/** Formats integer cents as "¥12.50" (or "12.50" without symbol). */
export function formatYuanFromCents(cents: number, withSymbol = true): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const yuan = (safe / 100).toFixed(2);
  return withSymbol ? `¥${yuan}` : yuan;
}

/** Parses user Yuan string into positive integer cents, or null if invalid. */
export function parseYuanToCents(input: string): number | null {
  const cleaned = input.trim().replace(/^¥/, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [wholeStr, fracStr = ""] = cleaned.split(".");
  const whole = Number(wholeStr);
  const frac = Number(fracStr.padEnd(2, "0"));
  const cents = whole * 100 + frac;
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 100_000_000) return null;
  return cents;
}