// The owner can switch /sleep-data between Supabase and the JSON files in data/monthlySleepRecords.
// Port of nextjs-resmed-dashboard's src/lib/data-source.ts. See DEVELOPMENT.md → Data source switch.
import { DATA_SOURCE_SWITCH } from "$app/env/private";
import { isDemoUser } from "#lib/server/demo.js";
import type { DataSource } from "#lib/types.js";

// A cookie, not localStorage, so the server can read it and the first paint already uses the right source.
export const DATA_SOURCE_COOKIE = "data-source";

// Only the owner may switch: the JSON files hold the owner's real nights, so the demo user always gets
// Supabase, whatever the cookie says. When DATA_SOURCE_SWITCH isn't "true", everyone gets Supabase.
export function canSwitchDataSource(email: string | undefined) {
  return DATA_SOURCE_SWITCH && !isDemoUser(email);
}

export function resolveDataSource(cookieValue: string | undefined, email: string | undefined): DataSource {
  return canSwitchDataSource(email) && cookieValue === "json" ? "json" : "supabase";
}
