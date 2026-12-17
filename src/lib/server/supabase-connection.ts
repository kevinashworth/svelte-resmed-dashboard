// Port of nextjs-resmed-dashboard's src/lib/supabase/connection-error.ts.
import { dev } from "$app/env";
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from "$app/env/public";

const LOG_INTERVAL_MS = 30_000;
const HEALTH_TIMEOUT_MS = 1_500;
const HEALTHY_CACHE_MS = 5_000;

let lastLoggedAt = 0;
let lastHealthyAt = 0;

export function supabaseUnreachableMessage() {
  if (!dev) return "The service is temporarily unavailable. Please try again later.";
  return [
    `Can't reach Supabase at ${PUBLIC_SUPABASE_URL}.`,
    "Start Docker, then run `npx supabase start` (see DEVELOPMENT.md).",
    "If it's already running, check PUBLIC_SUPABASE_URL in the resmed-local 1Password Environment.",
  ].join("\n");
}

// Logs at most once per interval, so a page full of requests doesn't flood the terminal.
export function reportSupabaseUnreachable() {
  const now = Date.now();
  if (now - lastLoggedAt < LOG_INTERVAL_MS) return;
  lastLoggedAt = now;
  console.error(`\n${supabaseUnreachableMessage()}\n`);
}

export function supabaseUnreachableResponse() {
  return new Response(supabaseUnreachableMessage(), {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// Dev only. Without this, the auth client retries a failed request with backoff for about a minute.
// Any HTTP response counts as reachable. Only a network failure or a timeout does not.
export async function isSupabaseReachable() {
  if (!dev) return true;
  if (Date.now() - lastHealthyAt < HEALTHY_CACHE_MS) return true;

  if (!PUBLIC_SUPABASE_URL) return true;

  try {
    await fetch(`${PUBLIC_SUPABASE_URL}/auth/v1/health`, {
      headers: PUBLIC_SUPABASE_PUBLISHABLE_KEY ? { apikey: PUBLIC_SUPABASE_PUBLISHABLE_KEY } : {},
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      cache: "no-store",
    });
    lastHealthyAt = Date.now();
    return true;
  } catch {
    return false;
  }
}
