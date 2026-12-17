// Port of nextjs-resmed-dashboard's src/lib/demo.ts.
// Demo mode adds a "Try the demo" button to /login that signs in as a shared demo user.
// Set DEMO_MODE=true with SUPABASE_DEMO_EMAIL and SUPABASE_DEMO_PASSWORD. They come from
// `$app/env/private`, so they can never reach the browser.
import { DEMO_MODE, SUPABASE_DEMO_EMAIL } from "$app/env/private";

export function isDemoMode() {
  return DEMO_MODE;
}

// True when the signed-in user is the shared demo user, so pages can hide the owner's personal details.
export function isDemoUser(email: string | undefined) {
  return Boolean(SUPABASE_DEMO_EMAIL && email && email.toLowerCase() === SUPABASE_DEMO_EMAIL.toLowerCase());
}
