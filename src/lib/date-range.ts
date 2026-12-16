import type { SelectedPresets } from "#lib/types.js";

export const toISODate = (date: Date): string => date.toISOString().split("T")[0];

function daysBefore(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(date.getDate() - days);
  return d;
}

/**
 * The start and end dates (YYYY-MM-DD) for a preset, relative to the newest
 * record. Returns null for "custom", whose dates are chosen by the user.
 */
export function presetRange(
  preset: SelectedPresets,
  oldestDate: Date,
  newestDate: Date,
): { startDate: string; endDate: string } | null {
  const year = newestDate.getFullYear();
  const month = newestDate.getMonth();
  const range = (start: Date, end: Date = newestDate) => ({
    startDate: toISODate(start),
    endDate: toISODate(end),
  });

  switch (preset) {
    case "last30":
      return range(daysBefore(newestDate, 30));
    case "last60":
      return range(daysBefore(newestDate, 60));
    case "last90":
      return range(daysBefore(newestDate, 90));
    case "last180":
      return range(daysBefore(newestDate, 180));
    case "lastMonth":
      return range(new Date(year, month - 1, 1), new Date(year, month, 0));
    case "lastYear":
      return range(new Date(year - 1, 0, 1), new Date(year, 0, 0));
    case "thisMonth":
      return range(new Date(year, month, 1), new Date(year, month + 1, 0));
    case "thisYear":
      return range(new Date(year, 0, 1));
    case "allTime":
      return range(oldestDate);
    case "custom":
      return null;
  }
}
