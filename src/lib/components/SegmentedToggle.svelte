<!-- Port of nextjs-resmed-dashboard's src/components/SegmentedToggle.tsx, with the same props and classes. -->
<script lang="ts">
  interface Option {
    label: string;
    value: string;
  }

  interface Props {
    options: [Option, Option];
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    label?: string;
    labelClass?: string;
  }

  let { options, value, onChange, disabled, label, labelClass }: Props = $props();

  const isOptionAActive = $derived(value === options[0].value);
  const isOptionBActive = $derived(value === options[1].value);
  const isInvalidValue = $derived(!isOptionAActive && !isOptionBActive);
  const isDisabled = $derived(disabled || isInvalidValue);

  $effect(() => {
    if (isInvalidValue) console.warn(`SegmentedToggle: Invalid value provided - ${value}`);
  });

  const sharedButtonClass = [
    "cursor-pointer border px-3 py-1.5 text-sm font-medium transition-all duration-200 select-none",
    "disabled:cursor-not-allowed disabled:opacity-50",
    "focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 focus-visible:outline-none",
  ];
  const activeClass = "z-10 border-accent-700 bg-accent-600 text-white shadow-sm";
  const inactiveClass = "border-gray-300 bg-white text-gray-700 hover:bg-gray-100";
</script>

<div class="flex items-center gap-3 bg-white">
  {#if label}
    <!-- svelte-ignore a11y_label_has_associated_control -->
    <label class={["text-sm font-semibold whitespace-nowrap text-accent-600", labelClass]}>{label}</label>
  {/if}
  <div role="radiogroup" aria-label={label || "Select option"} class="isolate flex rounded-md shadow-sm">
    <button
      aria-checked={isOptionAActive}
      disabled={isDisabled}
      role="radio"
      type="button"
      onclick={() => {
        if (!isOptionAActive) onChange(options[0].value);
      }}
      class={[sharedButtonClass, "relative z-0 -mr-px rounded-l-md", isOptionAActive ? activeClass : inactiveClass]}
    >
      {options[0].label}
    </button>
    <button
      aria-checked={isOptionBActive}
      disabled={isDisabled}
      role="radio"
      type="button"
      onclick={() => {
        if (!isOptionBActive) onChange(options[1].value);
      }}
      class={[sharedButtonClass, "relative z-0 -ml-px rounded-r-md", isOptionBActive ? activeClass : inactiveClass]}
    >
      {options[1].label}
    </button>
  </div>
</div>
