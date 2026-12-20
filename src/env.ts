// Environment variables (SvelteKit 3, which has no `$env/dynamic/*`). Import them from `$app/env/public` or
// `$app/env/private`.
// None is `static`, so each is read when the server starts, not at build time, and a change only needs a restart.
// The names are listed in env.example.
//
// Every variable is optional here, because `vite build` validates them while it analyses the routes, and
// CI builds without secrets. hooks.server.ts returns a 500 on every request if the Supabase ones are missing.
import { defineEnvVars } from "@sveltejs/kit/env";

/** An optional string: unset and empty both become `undefined`. */
const optional = (value: string | undefined) => value || undefined;
const bool = (value: string | undefined) => value === "true";

export const variables = defineEnvVars({
  PUBLIC_SUPABASE_URL: {
    public: true,
    schema: optional,
    description: "Supabase project URL. Required at runtime.",
  },
  PUBLIC_SUPABASE_PUBLISHABLE_KEY: {
    public: true,
    schema: optional,
    description:
      "Supabase publishable key. Required at runtime. Row Level Security protects the data, so it's safe in the browser.",
  },
  DEMO_MODE: {
    schema: bool,
    description: 'Set to "true" to show "Try the demo" on /login.',
  },
  SUPABASE_DEMO_EMAIL: {
    schema: optional,
    description: "The shared demo account. Keep it demo@example.com (see the protect_demo_user migration).",
  },
  SUPABASE_DEMO_PASSWORD: {
    schema: optional,
    description: "Password of the shared demo account.",
  },
  DATA_SOURCE_SWITCH: {
    schema: bool,
    description: 'Set to "true" to let the owner switch /sleep-data between Supabase and the JSON files.',
  },
  SENTRY_AUTH_TOKEN: {
    schema: optional,
    description: "The authentication token to use for all communication with Sentry.",
  },
});
