// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { JwtPayload, SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "#lib/supabase/database.types.js";

declare global {
  namespace App {
    // interface Error {}
    interface Locals {
      /** Server-side Supabase client for this request, created in hooks.server.ts. */
      supabase: SupabaseClient<Database>;
      /** The signed-in user's verified JWT claims, or null when signed out. */
      claims: JwtPayload | null;
    }
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }
}

export {};
