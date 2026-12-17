<!-- Port of nextjs-resmed-dashboard's src/components/Input.tsx, with the same classes. -->
<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  let { class: className, value = $bindable(), ...rest }: HTMLInputAttributes = $props();
</script>

<input
  class={[
    "rounded-md border border-gray-300 bg-white py-1.5 text-sm font-normal text-gray-900 shadow-xs transition-all duration-200 focus:ring-accent-500 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
    className,
  ]}
  bind:value
  {...rest}
/>
