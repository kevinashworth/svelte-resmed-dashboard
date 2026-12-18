import type { ChartData } from "#lib/types.js";

// Trailing mean of the last `windowSize` nights, in O(n). The first windowSize - 1 points average the nights so far.
// The same algorithm as nextjs-resmed-dashboard's src/lib/moving-average.ts, so both apps draw the same line.
export function movingAverage(data: ChartData[], windowSize: number): ChartData[] {
  const result: ChartData[] = [];
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i].value;
    if (i >= windowSize) sum -= data[i - windowSize].value;
    result.push({ date: data[i].date, value: sum / Math.min(i + 1, windowSize) });
  }
  return result;
}
