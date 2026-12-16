import { CHART_CONTROLS_STORAGE_KEY, LEGACY_STORAGE_KEYS, SELECTED_PRESETS, TAB_NAMES } from "#lib/constants.js";
import type { ChartControls } from "#lib/types.js";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isChartControls(value: unknown): value is ChartControls {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.startDate === "string" &&
    ISO_DATE.test(v.startDate) &&
    typeof v.endDate === "string" &&
    ISO_DATE.test(v.endDate) &&
    SELECTED_PRESETS.includes(v.selectedPreset as ChartControls["selectedPreset"]) &&
    TAB_NAMES.includes(v.currentTab as ChartControls["currentTab"])
  );
}

export function saveChartControls(controls: ChartControls): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHART_CONTROLS_STORAGE_KEY, JSON.stringify(controls));
    for (const key of LEGACY_STORAGE_KEYS) window.localStorage.removeItem(key);
  } catch (error) {
    // Storage can be full or disabled (e.g. some private-browsing modes).
    console.error("Error saving chart controls to local storage:", error);
  }
}

export function getChartControls(): ChartControls | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(CHART_CONTROLS_STORAGE_KEY);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    return isChartControls(parsed) ? parsed : null;
  } catch (error) {
    console.error("Error reading chart controls from local storage:", error);
    return null;
  }
}
