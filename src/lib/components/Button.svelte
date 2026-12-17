<!-- Port of nextjs-resmed-dashboard's src/components/Button.tsx, with the same variants and classes. -->
<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";

  const variantStyles = {
    primary: "border-accent-700 bg-accent-600 text-white hover:bg-accent-700",
    secondary: "border-gray-300 bg-white text-gray-700 hover:bg-gray-100",
  };

  type Props = HTMLButtonAttributes & { variant?: keyof typeof variantStyles };

  let { variant = "primary", type = "button", class: className, children, ...rest }: Props = $props();
</script>

<button
  {type}
  class={[
    "cursor-pointer rounded-md border px-3 py-1.5 text-sm font-medium shadow-sm transition-all duration-200 select-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
    variantStyles[variant],
    className,
  ]}
  {...rest}
>
  {@render children?.()}
</button>
