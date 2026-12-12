<!--
  Version B: <Chart> with the `marks` / `aboveMarks` / `tooltip` snippets.
  Chart draws the layer, grid, axes, baseline rule and hover highlight itself;
  axes are customized through `props.xAxis` / `props.yAxis`.
-->
<script lang="ts">
  import { Bars, Chart, Rule, Spline, Text } from "layerchart";
  import { format, PeriodType } from "@layerstack/utils";
  import { scaleBand } from "d3-scale";

  import MyTooltip from "../sleep-data/my-tooltip.svelte";
  import type { ChartData } from "#lib/types.js";
  import { withMovingAverage } from "#lib/chart-rows.js";

  interface Props {
    axisFormatFn?: (d: number) => string;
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
    yTicks?: number[];
  }

  let {
    axisFormatFn,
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
    yTicks,
  }: Props = $props();

  // One set of rows (bar value + moving average) so the tooltip always resolves to a bar.
  const rows = $derived(withMovingAverage(data, splineData));

  function sundayLabel(d: Date) {
    return new Date(d).getDay() === 0 ? format(d, PeriodType.Day, { variant: "short" }) : "";
  }
</script>

<Chart
  data={rows}
  x="date"
  xScale={scaleBand().padding(0.4)}
  y="value"
  yDomain={[0, null]}
  padding={{ left: 32, bottom: 24 }}
  tooltipContext={{ mode: "band" }}
  highlight={{ area: true }}
  props={{
    yAxis: {
      format: axisFormatFn,
      label: leftAxisLabel,
      classes: { label: "m-8 font-semibold text-base" },
      ticks: yTicks,
    },
    xAxis: { format: sundayLabel },
  }}
>
  {#snippet marks()}
    <Bars radius={4} rounded="top" class={classes.bars} />
    <Spline y="ma" class={classes.spline} />
  {/snippet}

  {#snippet aboveMarks({ context })}
    <Text
      x={context.width}
      y={lastMovingAverageDataPoint ? context.yScale(lastMovingAverageDataPoint) : 0}
      dy={lastMovingAverageDataPoint ? -12 : 0}
      value="Moving Average"
      textAnchor="end"
      class={classes.text}
    />
    {#if threshold}
      <Rule y={threshold.value} class="stroke-gray-400 stroke-1" />
      <Text
        x={context.width}
        y={context.yScale(threshold.value)}
        dy={-4}
        value={threshold.label}
        textAnchor="end"
        class="fill-gray-400 text-xs"
      />
    {/if}
  {/snippet}

  {#snippet tooltip()}
    <MyTooltip {valueFormatFn} />
  {/snippet}
</Chart>
