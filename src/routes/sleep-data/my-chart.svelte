<!--
  Sleep-data chart, built on layerchart's simplified <BarChart>, or <AreaChart> when `chartType` is "area"
  (the Area/Columns toggle, as in the Next app). BarChart draws the bars (radius 4, rounded top), grid, axes,
  baseline rule, band tooltip context and hover highlight. Only the moving-average spline is added (`aboveMarks`);
  the labels are data-positioned `annotations`, so no pixel math with width / yScale is needed.
-->
<script lang="ts">
  import { AreaChart, BarChart, Spline, type ChartAnnotations, type TicksConfig } from "layerchart";

  import MyTooltip from "./my-tooltip.svelte";
  import type { ChartData } from "#lib/types.js";
  import { withMovingAverage } from "#lib/chart-rows.js";

  interface Props {
    axisFormatFn?: (d: number) => string;
    /** Columns (bars) or an area. Defaults to columns. */
    chartType?: "area" | "columns";
    classes: {
      bars: string;
      spline: string;
      text: string;
    };
    data: ChartData[];
    lastMovingAverageDataPoint?: number;
    leftAxisLabel: string;
    splineData: ChartData[];
    threshold?: { value: number; label: string };
    valueFormatFn: (value: number) => string;
    /** y-axis domain; `null` means "use the data's max". Defaults to `[0, null]`. */
    yDomain?: [number, number | null];
    /** Number, values, or a function of the scale (e.g. `ticksEvery(60)`); each tick gets a grid line. */
    yTicks?: TicksConfig;
  }

  let {
    axisFormatFn,
    chartType = "columns",
    classes = {
      bars: "fill-score/80",
      spline: "stroke-score invert",
      text: "fill-score stroke-score/60 text-xs invert",
    },
    data,
    lastMovingAverageDataPoint = 0,
    leftAxisLabel,
    splineData,
    threshold,
    valueFormatFn,
    yDomain = [0, null],
    yTicks,
  }: Props = $props();

  // One set of rows (bar value + moving average) so the tooltip always resolves to a bar.
  const rows = $derived(withMovingAverage(data, splineData));

  // The same y axis for both chart types.
  const yAxis = $derived({
    classes: { label: "m-8 font-semibold text-base" },
    format: axisFormatFn,
    // Draw grid lines from the axis so every tick (custom or default) has its line.
    grid: true,
    label: leftAxisLabel,
    ticks: yTicks,
  });

  // e.g. "1/4"
  const dayFormat = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric" });

  function sundayLabel(d: Date) {
    return new Date(d).getDay() === 0 ? dayFormat.format(d) : "";
  }

  const annotations: ChartAnnotations = $derived.by(() => {
    const result: ChartAnnotations = [];
    const lastPoint = splineData.at(-1);
    if (lastPoint && lastMovingAverageDataPoint) {
      result.push({
        type: "point",
        x: lastPoint.date,
        y: lastMovingAverageDataPoint,
        r: 3,
        label: "Moving Average",
        labelPlacement: "top-left",
        props: {
          label: { class: classes.text },
          circle: { class: classes.text },
        },
      });
    }
    if (threshold) {
      result.push({
        type: "line",
        y: threshold.value,
        label: threshold.label,
        labelPlacement: "top-right",
        props: {
          line: { class: "stroke-gray-400 stroke-1" },
          label: { class: "fill-gray-400 text-xs font-bold" },
        },
      });
    }
    return result;
  });
</script>

{#if chartType === "area"}
  <!-- No line along the top of the area, as in the Next app. The time axis picks its own date labels. -->
  <AreaChart
    {annotations}
    data={rows}
    grid={false}
    padding={{ bottom: 24, left: 32 }}
    props={{
      area: { class: classes.bars, fillOpacity: 1, line: false },
      yAxis,
    }}
    x="date"
    y="value"
    {yDomain}
    yNice={false}
  >
    {#snippet aboveMarks()}
      <Spline y="ma" class={classes.spline} />
    {/snippet}

    {#snippet tooltip()}
      <MyTooltip {valueFormatFn} />
    {/snippet}
  </AreaChart>
{:else}
  <BarChart
    {annotations}
    data={rows}
    grid={false}
    highlight={false}
    padding={{ bottom: 24, left: 32 }}
    props={{
      bars: { class: classes.bars, strokeWidth: 0 },
      xAxis: { format: sundayLabel },
      yAxis,
    }}
    x="date"
    y="value"
    {yDomain}
    yNice={false}
  >
    {#snippet aboveMarks()}
      <Spline y="ma" class={classes.spline} />
    {/snippet}

    {#snippet tooltip()}
      <MyTooltip {valueFormatFn} />
    {/snippet}
  </BarChart>
{/if}
