<!-- Port of nextjs-resmed-dashboard's src/components/Select.tsx, with the same props and classes. -->
<script lang="ts">
  import type { HTMLSelectAttributes } from "svelte/elements";

  interface Props extends HTMLSelectAttributes {
    labelClass?: string;
    selectClass?: string;
  }

  // `name` is the visible label text. The select keeps its `id`, or falls back to `name` when it has none.
  let { labelClass, selectClass, id, name, value = $bindable(), children, ...rest }: Props = $props();

  const selectId = $derived(id || name || undefined);
  const showLabel = $derived(!!name);
  const ariaLabel = $derived(showLabel ? undefined : selectId || "Select an option");
</script>

<div class="flex items-center gap-3 bg-white">
  {#if showLabel}
    <label class={["text-sm font-semibold whitespace-nowrap text-accent-600", labelClass]} for={selectId}>{name}</label>
  {/if}
  <select
    id={selectId}
    aria-label={ariaLabel}
    class={[
      "rounded border-gray-300 bg-white text-sm text-black shadow-sm focus:ring-0 focus-visible:shadow-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none",
      selectClass,
    ]}
    bind:value
    {...rest}
  >
    {@render children?.()}
  </select>
</div>
