import type { SelectedPresets, TabNames } from "#lib/types.js";

// The same as nextjs-resmed-dashboard's src/lib/constants.ts.

export const CHART_CONTROLS_STORAGE_KEY = "my-resmed-dashboard";

export const SELECTED_PRESETS: readonly SelectedPresets[] = [
  "last30",
  "last60",
  "last90",
  "last180",
  "last365",
  "lastMonth",
  "lastYear",
  "thisMonth",
  "thisYear",
  "allTime",
  "custom",
];

export const TAB_NAMES: readonly TabNames[] = ["events", "hours", "leak", "mask", "score", "scoreBreakdown"];

// Days. At or above this range, the charts switch to areas; below it, to columns. The same as the Next app.
export const LONG_RANGE_THRESHOLD = 365;
