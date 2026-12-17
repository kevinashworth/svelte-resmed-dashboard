// Mirrors nextjs-resmed-dashboard's src/app/login/actions.ts: the same messages and the same checks.
// Form actions run on the server: the password goes from the form to the action, and only a session cookie comes back.
import { isAuthRetryableFetchError, type SupabaseClient } from "@supabase/supabase-js";
import { fail, redirect } from "@sveltejs/kit";

import { SUPABASE_DEMO_EMAIL, SUPABASE_DEMO_PASSWORD } from "$app/env/private";
import { isDemoMode } from "#lib/server/demo.js";
import { reportSupabaseUnreachable, supabaseUnreachableMessage } from "#lib/server/supabase-connection.js";
import type { Database } from "#lib/supabase/database.types.js";

import type { Actions, PageServerLoad } from "./$types";

const DEMO_UNAVAILABLE = "The demo isn't available right now.";

// Read per request, so turning demo mode on or off only needs a restart.
export const load: PageServerLoad = () => ({ demoMode: isDemoMode() });

// Signs in and redirects to the charts, or returns the error so each action can choose its message.
async function signInWithPassword(supabase: SupabaseClient<Database>, email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return error;
  redirect(303, "/sleep-data");
}

// Each failure says which form it came from (`source`), so the page shows the error under that form.
export const actions = {
  signIn: async ({ request, locals }) => {
    const formData = await request.formData();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    if (!email || !password) {
      return fail(400, { source: "signIn" as const, error: "Enter your email and password.", email });
    }

    const error = await signInWithPassword(locals.supabase, email, password);
    if (isAuthRetryableFetchError(error)) {
      reportSupabaseUnreachable();
      return fail(503, { source: "signIn" as const, error: supabaseUnreachableMessage(), email });
    }
    // Wrong password and unknown email share one message, so it doesn't reveal which accounts exist.
    // Anything else, such as a rate limit or an outage, gets a generic message instead of blaming the password.
    const message =
      error.code === "invalid_credentials" ? "Incorrect email or password." : "Sign-in failed. Please try again later.";
    return fail(400, { source: "signIn" as const, error: message, email });
  },

  // The button only shows in demo mode, but anyone can post to an action directly, so check again here.
  demo: async ({ locals }) => {
    if (!isDemoMode() || !SUPABASE_DEMO_EMAIL || !SUPABASE_DEMO_PASSWORD) {
      return fail(400, { source: "demo" as const, error: DEMO_UNAVAILABLE });
    }

    const error = await signInWithPassword(locals.supabase, SUPABASE_DEMO_EMAIL, SUPABASE_DEMO_PASSWORD);
    if (isAuthRetryableFetchError(error)) {
      reportSupabaseUnreachable();
      return fail(503, { source: "demo" as const, error: supabaseUnreachableMessage() });
    }
    return fail(400, { source: "demo" as const, error: DEMO_UNAVAILABLE });
  },

  signOut: async ({ locals }) => {
    await locals.supabase.auth.signOut();
    redirect(303, "/login");
  },
} satisfies Actions;
