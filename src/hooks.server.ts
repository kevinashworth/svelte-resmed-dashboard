import * as Sentry from "@sentry/sveltekit";
// The SvelteKit counterpart of nextjs-resmed-dashboard's src/proxy.ts and src/lib/supabase/proxy.ts.
// It runs on every request: it creates the request's Supabase client, refreshes the session cookies,
// and sends signed-out visitors to /login.
import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "@sveltejs/kit";
import { sequence, type Handle } from "@sveltejs/kit/hooks";

import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from "$app/env/public";
import type { Database } from "#lib/supabase/database.types.js";
import { isDemoMode, isDemoUser } from "#lib/server/demo.js";
import {
  isSupabaseReachable,
  reportSupabaseUnreachable,
  supabaseUnreachableResponse,
} from "#lib/server/supabase-connection.js";

export const handle: Handle = sequence(Sentry.sentryHandle(), async ({ event, resolve }) => {
  // Required at runtime, but optional in src/env.ts (see the comment there).
  if (!PUBLIC_SUPABASE_URL || !PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    console.error("PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set (see env.example).");
    return new Response("The service isn't configured.", { status: 500, headers: { "Cache-Control": "no-store" } });
  }

  if (!(await isSupabaseReachable())) {
    reportSupabaseUnreachable();
    return supabaseUnreachableResponse();
  }

  // setHeaders throws if a header is set twice, and setAll can run more than once in a request
  // (a session refresh here, then a sign-in or sign-out in a form action).
  const headersSent = new Set<string>();

  // One client per request, never shared between requests.
  event.locals.supabase = createServerClient<Database>(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => event.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        // SvelteKit needs an explicit path. "/" matches what @supabase/ssr sets by default.
        cookiesToSet.forEach(({ name, value, options }) => event.cookies.set(name, value, { ...options, path: "/" }));
        // Cache-Control headers that stop a CDN caching a response that refreshes the session.
        const newHeaders = Object.fromEntries(Object.entries(headers).filter(([name]) => !headersSent.has(name)));
        Object.keys(newHeaders).forEach((name) => headersSent.add(name));
        event.setHeaders(newHeaders);
      },
    },
  });

  // Verifies the JWT, and refreshes the session if it has expired. Run nothing between
  // createServerClient and getClaims(), or users can be signed out at random.
  const { data, error } = await event.locals.supabase.auth.getClaims();

  // A network failure isn't the same as being signed out, so don't redirect to the login page.
  if (error && isAuthRetryableFetchError(error)) {
    reportSupabaseUnreachable();
    return supabaseUnreachableResponse();
  }

  event.locals.claims = data?.claims ?? null;

  // Turning demo mode off also ends demo sessions that are still signed in. "local" signs out only
  // this browser; the redirect below then sends it to /login with the session cookies cleared.
  if (event.locals.claims && !isDemoMode() && isDemoUser(event.locals.claims.email)) {
    await event.locals.supabase.auth.signOut({ scope: "local" });
    event.locals.claims = null;
  }

  const isLoginPage = event.url.pathname.startsWith("/login");

  // Signed-out visitors go to the login page. Refreshed cookies set above are kept on the redirect.
  if (!event.locals.claims && !isLoginPage) {
    redirect(307, "/login");
  }

  // Signed-in users don't need the login page. POSTs still go through, so sign-out works.
  if (event.locals.claims && isLoginPage && event.request.method === "GET") {
    redirect(307, "/sleep-data");
  }

  return resolve(event);
});
export const handleError = Sentry.handleErrorWithSentry();
