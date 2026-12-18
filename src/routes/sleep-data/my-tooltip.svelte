<script lang="ts">
  import { Tooltip } from "layerchart";

  interface Props {
    valueFormatFn: (value: number) => string;
    labelFormatFn?: (date: Date) => string;
    /**
     * For a stacked chart (the Breakdown tab): one row per series, showing the row's value under its `key` with a
     * color dot, then the total, formatted with `valueFormatFn`. Without it, the tooltip shows the one `value`.
     */
    series?: { key: string; label: string; color: string }[];
  }

  // e.g. "Sunday, January 4"
  const labelFormat = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  function defaultLabelFormatFn(date: Date): string {
    return labelFormat.format(date);
  }

  let { valueFormatFn, labelFormatFn = defaultLabelFormatFn, series }: Props = $props();

  // The date and the value (or total) look the same in every tooltip.
  const labelClass = "text-2xs text-black mx-auto tracking-tighter font-extralight";
  const valueClass = "font-bold text-sm text-black";
</script>

<Tooltip.Root
  variant="none"
  x="data"
  y="data"
  yOffset={4}
  anchor="bottom"
  motion="none"
  contained={false}
  class="rounded-xl border border-gray-400 bg-white p-2 whitespace-nowrap drop-shadow-lg"
>
  {#snippet children({ data })}
    {#if series}
      <div class="flex flex-col items-center gap-1">
        <div class={labelClass}>{labelFormatFn(data.date)}</div>
        <Tooltip.List>
          {#each series as s (s.key)}
            <Tooltip.Item
              classes={{ label: "text-xs text-black", value: "text-xs text-black" }}
              color={s.color}
              label={s.label}
              value={data[s.key]}
              valueAlign="right"
            />
          {/each}
        </Tooltip.List>
        <div class={valueClass}>{valueFormatFn(series.reduce((sum, s) => sum + data[s.key], 0))}</div>
      </div>
    {:else}
      <Tooltip.Item
        classes={{
          root: "flex flex-col justify-center items-center gap-1",
          label: labelClass,
          value: valueClass,
        }}
        value={valueFormatFn(data.value)}
        valueAlign="center"
        label={labelFormatFn(data.date)}
      />
    {/if}
  {/snippet}
</Tooltip.Root>
