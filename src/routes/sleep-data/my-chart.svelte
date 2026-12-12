<script lang="ts">
  import { Axis, Bars, Chart, Spline, Svg, Text } from "layerchart";
  import { format, PeriodType } from "@layerstack/utils";
  import { scaleBand } from "d3-scale";

  import MyTooltip from "./my-tooltip.svelte";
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
    valueFormatFn: (value: number) => string;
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
    valueFormatFn,
  }: Props = $props();

  // One set of rows (bar value + moving average) so the tooltip always resolves to a bar.
  const rows = $derived(withMovingAverage(data, splineData));
</script>

<Chart
  data={rows}
  x="date"
  xScale={scaleBand().padding(0.4)}
  y="value"
  yDomain={[0, null]}
  padding={{ left: 32, bottom: 24 }}
  tooltipContext={{ mode: "band" }}
>
  {#snippet children({ context })}
    <Svg>
      <Axis
        placement="left"
        format={axisFormatFn}
        grid
        rule
        label={leftAxisLabel}
        classes={{
          label: "m-8 font-semibold text-base",
        }}
      />
      <Axis
        placement="bottom"
        format={(d) => {
          const date = new Date(d);
          return date.getDay() === 0 ? format(d, PeriodType.Day, { variant: "short" }) : "";
        }}
        rule
      />
      <Bars radius={4} rounded="top" class={classes.bars} />
      <Spline y="ma" class={classes.spline} />
      <Text
        x={context.width}
        y={lastMovingAverageDataPoint ? context.yScale(lastMovingAverageDataPoint) : 0}
        dy={lastMovingAverageDataPoint ? -12 : 0}
        value="Moving Average"
        textAnchor="end"
        class={classes.text}
      />
    </Svg>
    <MyTooltip {valueFormatFn} />
  {/snippet}
</Chart>
