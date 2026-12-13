<script lang="ts">
  import { Tooltip } from "layerchart";

  interface Props {
    valueFormatFn: (value: number) => string;
    labelFormatFn?: (date: Date) => string;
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

  let { valueFormatFn, labelFormatFn = defaultLabelFormatFn }: Props = $props();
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
    <Tooltip.Item
      classes={{
        root: "flex flex-col justify-center items-center gap-1",
        label: "text-2xs text-black mx-auto tracking-tighter font-extralight",
        value: "font-bold text-sm text-black",
      }}
      value={valueFormatFn(data.value)}
      valueAlign="center"
      label={labelFormatFn(data.date)}
    />
  {/snippet}
</Tooltip.Root>
