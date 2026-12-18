import type { SelectedPresets, TabNames } from "#lib/types.js";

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

export const TAB_NAMES: readonly TabNames[] = ["events", "hours", "leak", "mask", "score"];
