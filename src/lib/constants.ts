import type { SelectedPresets, TabNames } from "#lib/types.js";

export const CHART_CONTROLS_STORAGE_KEY = "my-resmed-dashboard";

/** Keys used before the controls were stored as one JSON object. */
export const LEGACY_STORAGE_KEYS = ["selectedPreset", "startDate", "endDate", "currentTab"] as const;

export const SELECTED_PRESETS: readonly SelectedPresets[] = [
  "last30",
  "last60",
  "last90",
  "last180",
  "lastMonth",
  "lastYear",
  "thisMonth",
  "thisYear",
  "allTime",
  "custom",
];

export const TAB_NAMES: readonly TabNames[] = ["events", "hours", "leak", "mask", "score"];
