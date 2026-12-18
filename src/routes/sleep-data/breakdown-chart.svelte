<!--
  The Score Breakdown tab: the four components of the myAir score stacked, with the score's moving average and
  its last-point marker, as on the Next app's Breakdown tab. Columns or areas, like MyChart. The legend is
  layerchart's default; the tooltip is MyTooltip, listing each component and the total (the myAir score).
-->
<script lang="ts">
  import { AreaChart, BarChart, Spline, type ChartAnnotations } from "layerchart";

  import { formatValue } from "#lib/format.js";
  import type { ChartData, ChartSeries } from "#lib/types.js";

  import MyTooltip from "./my-tooltip.svelte";

  interface Props {
    /** Columns (bars) or areas. Defaults to columns. */
    chartType?: "area" | "columns";
    components: ChartSeries["scoreBreakdown"];
    /** The myAir score's moving average. */
    movingAverage: ChartData[];
  }

  let { chartType = "columns", components, movingAverage }: Props = $props();

  // The same order and colors as the Next app's breakdown.
  const series = [
    { key: "usage", label: "Usage", color: "var(--color-hours)" },
    { key: "ahi", label: "Events", color: "var(--color-events)" },
    { key: "mask", label: "Mask On/Off", color: "var(--color-mask)" },
    { key: "leak", label: "Mask Seal", color: "var(--color-leak)" },
  ];

  // One row per night with each component's score, and the moving average as `ma` (see withMovingAverage). The
  // four series come from the same filtered records, so their indexes line up.
  const rows = $derived.by(() => {
    const maByTime = new Map(movingAverage.map((d) => [d.date.getTime(), d.value]));
    return components.usage.map((d, i) => ({
      date: d.date,
      usage: d.value,
      ahi: components.ahi[i].value,
      mask: components.mask[i].value,
      leak: components.leak[i].value,
      ma: maByTime.get(d.date.getTime()),
    }));
  });

  const markerClass = "fill-score stroke-score/60 text-xs invert";
  const annotations: ChartAnnotations = $derived.by(() => {
    const lastPoint = movingAverage.at(-1);
    if (!lastPoint) return [];
    return [
      {
        type: "point",
        x: lastPoint.date,
        y: lastPoint.value,
        r: 3,
        label: "Moving Average",
        labelPlacement: "top-left",
        props: { label: { class: markerClass }, circle: { class: markerClass } },
      },
    ];
  });

  const yAxis = {
    classes: { label: "m-8 font-semibold text-base" },
    format: (d: number) => d.toFixed(0),
    grid: true,
    label: "Sleep Score",
    ticks: [0, 20, 40, 60, 80, 100],
  };

  // e.g. "1/4", on Sundays only, as in MyChart.
  const dayFormat = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric" });
  function sundayLabel(d: Date) {
    return new Date(d).getDay() === 0 ? dayFormat.format(d) : "";
  }
</script>

{#if chartType === "area"}
  <AreaChart
    {annotations}
    data={rows}
    grid={false}
    legend
    padding={{ bottom: 48, left: 32 }}
    props={{ area: { fillOpacity: 0.8, line: false }, yAxis }}
    {series}
    seriesLayout="stack"
    x="date"
    yDomain={[0, 100]}
    yNice={false}
  >
    {#snippet aboveMarks()}
      <Spline y="ma" class="stroke-score invert" />
    {/snippet}

    {#snippet tooltip()}
      <MyTooltip {series} valueFormatFn={formatValue.score} />
    {/snippet}
  </AreaChart>
{:else}
  <BarChart
    {annotations}
    data={rows}
    grid={false}
    highlight={false}
    legend
    padding={{ bottom: 48, left: 32 }}
    props={{ bars: { strokeWidth: 0 }, xAxis: { format: sundayLabel }, yAxis }}
    {series}
    seriesLayout="stack"
    x="date"
    yDomain={[0, 100]}
    yNice={false}
  >
    {#snippet aboveMarks()}
      <Spline y="ma" class="stroke-score invert" />
    {/snippet}

    {#snippet tooltip()}
      <MyTooltip {series} valueFormatFn={formatValue.score} />
    {/snippet}
  </BarChart>
{/if}
