/**
 * Report periods are calendar days in WIB (Asia/Jakarta). Vercel runs the
 * server in UTC, so every boundary is computed in WIB and converted back.
 */
export const REPORT_PERIODS = [
  { value: "today", label: "Hari ini" },
  { value: "7d", label: "7 hari" },
  { value: "30d", label: "30 hari" },
  { value: "month", label: "Bulan ini" },
] as const;

export type ReportPeriod = (typeof REPORT_PERIODS)[number]["value"];

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function parsePeriod(value: string | string[] | undefined): ReportPeriod {
  const raw = Array.isArray(value) ? value[0] : value;
  const found = REPORT_PERIODS.find((period) => period.value === raw);
  return found?.value ?? "7d";
}

export function periodStart(period: ReportPeriod, now: Date): Date {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const year = wib.getUTCFullYear();
  const month = wib.getUTCMonth();
  const day = wib.getUTCDate();

  let startUtc: number;
  switch (period) {
    case "today":
      startUtc = Date.UTC(year, month, day);
      break;
    case "30d":
      startUtc = Date.UTC(year, month, day - 29);
      break;
    case "month":
      startUtc = Date.UTC(year, month, 1);
      break;
    case "7d":
    default:
      startUtc = Date.UTC(year, month, day - 6);
      break;
  }

  return new Date(startUtc - WIB_OFFSET_MS);
}

const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "2026-12-15" for the Jakarta calendar day of an instant. */
export function wibDayKey(date: Date): string {
  return dayKeyFormatter.format(date);
}

/** Ordered day keys covered by the period, ending with today in WIB. */
export function periodDayKeys(period: ReportPeriod, now: Date): string[] {
  const startWibMs = periodStart(period, now).getTime() + WIB_OFFSET_MS;
  const nowWib = new Date(now.getTime() + WIB_OFFSET_MS);
  const todayWibMs = Date.UTC(
    nowWib.getUTCFullYear(),
    nowWib.getUTCMonth(),
    nowWib.getUTCDate(),
  );

  const keys: string[] = [];
  for (let t = startWibMs; t <= todayWibMs; t += DAY_MS) {
    keys.push(new Date(t).toISOString().slice(0, 10));
  }
  return keys;
}
