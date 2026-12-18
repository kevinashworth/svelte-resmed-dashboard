// Loads the sleep records, from Supabase or from the JSON files, in one shape.
// The counterpart of nextjs-resmed-dashboard's src/app/sleep-data/get-data.ts.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "#lib/supabase/database.types.js";
import type { ChartData, SleepRecord } from "#lib/types.js";

const PAGE_SIZE = 1000;

// The signed-in user's records from Supabase, oldest first. Row Level Security limits the rows to that user.
export async function getFromSupabase(supabase: SupabaseClient<Database>): Promise<SleepRecord[]> {
  const rows = [];
  // Supabase returns at most 1,000 rows per request, so read in pages.
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("sleep_records")
      // Only the columns the charts use, not user_id or created_at.
      .select(
        "start_date,total_usage,sleep_score,usage_score,ahi_score,mask_score,leak_score,ahi,mask_pair_count,leak_percentile",
      )
      .order("start_date")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
  }

  // Database rows are snake_case; SleepRecord uses the JSON files' camelCase names.
  return rows.map((row) => ({
    startDate: row.start_date,
    totalUsage: row.total_usage,
    sleepScore: row.sleep_score,
    usageScore: row.usage_score,
    ahiScore: row.ahi_score,
    maskScore: row.mask_score,
    leakScore: row.leak_score,
    ahi: row.ahi,
    maskPairCount: row.mask_pair_count,
    leakPercentile: row.leak_percentile,
  }));
}

// Vite bundles the JSON into the server function at build time, so it works on Vercel with no fs (Next reads
// the files with fs instead). This module is under src/lib/server/, so SvelteKit refuses to let it, and the
// owner's real nights, reach the browser.
const jsonFiles = import.meta.glob<SleepRecord[]>("/data/monthlySleepRecords/*.json", {
  eager: true,
  import: "default",
});

// The owner's records from the JSON files, oldest first. Only the owner can reach this (see
// src/lib/server/data-source.ts). The files already use SleepRecord's camelCase names.
export function getFromJson(): SleepRecord[] {
  return Object.values(jsonFiles)
    .flat()
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

// One series per chart, oldest first. Returns null when there are no records.
export function toChartSeries(records: SleepRecord[]) {
  if (records.length === 0) return null;

  const series = (group: string, value: (record: SleepRecord) => number): ChartData[] =>
    records.map((record) => ({ group, date: new Date(record.startDate), value: value(record) }));

  return {
    oldestDate: new Date(records[0].startDate),
    newestDate: new Date(records[records.length - 1].startDate),
    eventsData: series("Events", (r) => r.ahi),
    leakPercentileData: series("Mask Seal", (r) => r.leakPercentile),
    maskPairCountData: series("Mask On/Off", (r) => r.maskPairCount),
    sleepScoreData: series("myAir Score", (r) => r.sleepScore),
    totalUsageData: series("Usage Hours", (r) => r.totalUsage),
  };
}
