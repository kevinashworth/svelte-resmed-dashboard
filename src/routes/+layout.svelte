<script lang="ts">
  import "../app.css";

  let { children } = $props();
</script>

<!-- The same title and description on every page, like the Next app's root layout metadata. -->
<svelte:head>
  <title>Kevin’s Resmed Sleep Data Dashboard</title>
  <meta
    name="description"
    content="I built this Sleep Data Dashboard to view my `Resmed myAir` data with different timelines - Built with SvelteKit, Svelte, Tailwind CSS, and TypeScript"
  />
</svelte:head>

<main class="m-1 p-1">
  {@render children()}
</main>
