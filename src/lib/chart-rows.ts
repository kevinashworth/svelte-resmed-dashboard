import type { ChartData } from "#lib/types.js";

export type ChartRow = ChartData & { ma?: number };

/**
 * Attach each day's moving-average value to its bar row as `ma`.
 *
 * In LayerChart 2, a mark given its own `data` (e.g. `<Spline data={…}>`) adds those rows to the
 * chart's `flatData`, which the tooltip hit-tests. The moving-average rows share each bar's date,
 * so the tooltip would resolve to the smoothed value instead of the bar. Keeping one set of rows
 * and drawing the spline with `y="ma"` avoids that.
 */
export function withMovingAverage(data: ChartData[], movingAverage: ChartData[]): ChartRow[] {
  const maByTime = new Map(movingAverage.map((d) => [d.date.getTime(), d.value]));
  return data.map((d) => ({ ...d, ma: maByTime.get(d.date.getTime()) }));
}
