import type { getDashboardSummary } from "@/serverFunctions/dashboard";

export type DashboardSummary = Awaited<ReturnType<typeof getDashboardSummary>>;

/** "$4.2K": compact, whole thousands without a decimal. */
export function formatMoneyCompact(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: value % 1000 === 0 ? 0 : 1,
    }).format(value);
  } catch {
    // A currency code Intl doesn't know.
    return `${Math.round(value).toLocaleString()} ${currency}`;
  }
}

const PERCENT = new Intl.NumberFormat(undefined, {
  style: "percent",
  maximumFractionDigits: 0,
});

export function formatPercent(rate: number): string {
  return PERCENT.format(rate);
}

/** "1 deal", "3 deals". */
export function formatCount(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

const MONTH = new Intl.DateTimeFormat(undefined, {
  month: "short",
  timeZone: "UTC",
});

/** "Oct" for "2026-10", a UTC calendar month as the server counts them. */
export function monthLabel(month: string): string {
  return MONTH.format(new Date(`${month}-01T00:00:00Z`));
}
