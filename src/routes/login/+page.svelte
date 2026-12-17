<!-- Mirrors nextjs-resmed-dashboard's src/app/login: the same forms, messages and pending text. -->
<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import Input from "#lib/components/Input.svelte";

  import type { PageProps } from "./$types";

  let { data, form }: PageProps = $props();

  // Set while a submission is in flight; the counterpart of useActionState's isPending.
  let signingIn = $state(false);
  let openingDemo = $state(false);

  const signInError = $derived(form?.source === "signIn" ? form.error : null);
  const demoError = $derived(form?.source === "demo" ? form.error : null);
</script>

{#snippet formError(message: string | null)}
  {#if message}
    <p role="alert" class="text-sm text-red-700">{message}</p>
  {/if}
{/snippet}

<div class="flex min-h-[80vh] flex-col items-center justify-center gap-6">
  <h1 class="mb-4 text-xl font-bold text-accent-500">Sign in to view sleep data</h1>

  <form
    method="POST"
    action="?/signIn"
    class="flex w-72 flex-col gap-3"
    use:enhance={() => {
      signingIn = true;
      return async ({ update }) => {
        // Keep what the user typed if sign-in fails.
        await update({ reset: false });
        signingIn = false;
      };
    }}
  >
    <label class="flex flex-col gap-1 text-sm font-medium text-gray-700">
      Email
      <Input
        name="email"
        type="email"
        autocomplete="email"
        required
        value={form?.source === "signIn" ? form.email : ""}
      />
    </label>
    <label class="flex flex-col gap-1 text-sm font-medium text-gray-700">
      Password
      <Input name="password" type="password" autocomplete="current-password" required />
    </label>
    {@render formError(signInError)}
    <div class="mt-4">
      <Button type="submit" disabled={signingIn} class="w-full">
        {signingIn ? "Signing in…" : "Sign in"}
      </Button>
    </div>
  </form>

  {#if data.demoMode}
    <p class="text-sm text-gray-500">or</p>
    <form
      method="POST"
      action="?/demo"
      class="flex w-72 flex-col gap-3"
      use:enhance={() => {
        openingDemo = true;
        return async ({ update }) => {
          await update();
          openingDemo = false;
        };
      }}
    >
      <Button type="submit" variant="secondary" disabled={openingDemo} class="w-full">
        {openingDemo ? "Opening the demo…" : "Try the demo"}
      </Button>
      {@render formError(demoError)}
    </form>
  {/if}
</div>
