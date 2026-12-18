import type { SelectedPresets } from "#lib/types.js";

// The same function as nextjs-resmed-dashboard's src/lib/date-range.ts.

const DAY_MS = 24 * 60 * 60 * 1000;

const toISODate = (date: Date) => date.toISOString().slice(0, 10);

// The start and end dates (YYYY-MM-DD) for a preset, relative to the newest record. Returns null for "custom",
// whose dates are chosen by the user. `new Date("YYYY-MM-DD")` is midnight UTC, so all the arithmetic is in UTC
// and the result doesn't depend on the browser's time zone.
export function presetRange(
  preset: SelectedPresets,
  oldestDate: string,
  newestDate: string,
): { startDate: string; endDate: string } | null {
  const newest = new Date(newestDate);
  const year = newest.getUTCFullYear();
  const month = newest.getUTCMonth();
  const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));
  const daysAgo = (days: number) => new Date(newest.getTime() - days * DAY_MS);
  const range = (start: Date, end: Date = newest) => ({ startDate: toISODate(start), endDate: toISODate(end) });

  switch (preset) {
    case "last30":
      return range(daysAgo(30));
    case "last60":
      return range(daysAgo(60));
    case "last90":
      return range(daysAgo(90));
    case "last180":
      return range(daysAgo(180));
    case "last365":
      return range(daysAgo(365));
    case "lastMonth":
      return range(utc(year, month - 1, 1), utc(year, month, 0));
    case "lastYear":
      return range(utc(year - 1, 0, 1), utc(year, 0, 0));
    case "thisMonth":
      return range(utc(year, month, 1), utc(year, month + 1, 0));
    case "thisYear":
      return range(utc(year, 0, 1));
    case "allTime":
      return { startDate: oldestDate, endDate: newestDate };
    case "custom":
      return null;
  }
}
