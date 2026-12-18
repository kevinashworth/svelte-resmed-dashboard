export interface SleepRecord {
  ahi: number; // EVENTS (shown as events/hr)
  ahiScore: number;
  leakPercentile: number; // MASK SEAL (shown as L/min)
  leakScore: number;
  maskPairCount: number; // MASK ON/OFF (shown as times)
  maskScore: number;
  sleepScore: number; // MYAIR SCORE (shown as /100)
  startDate: string;
  totalUsage: number; // USAGE HOURS (minutes, shown as hrs and mins)
  usageScore: number;
}

export interface ChartData {
  group: string;
  date: Date;
  value: number;
}

export type IconNames = "events" | "hours" | "leak" | "mask" | "score";
export type TabNames = IconNames;

export type SelectedPresets =
  | "last30"
  | "last60"
  | "last90"
  | "last180"
  | "lastMonth"
  | "lastYear"
  | "thisMonth"
  | "thisYear"
  | "allTime"
  | "custom";

export type ChartControls = {
  startDate: string;
  endDate: string;
  selectedPreset: SelectedPresets;
  currentTab: TabNames;
};

export type DataSource = "supabase" | "json";
