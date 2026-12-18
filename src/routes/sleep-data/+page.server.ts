import { redirect } from "@sveltejs/kit";

import { DATA_SOURCE_COOKIE, canSwitchDataSource, resolveDataSource } from "#lib/server/data-source.js";
import { getFromJson, getFromSupabase, toChartSeries } from "#lib/server/data.js";
import { isDemoUser } from "#lib/server/demo.js";

import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, cookies }) => {
  // hooks.server.ts already redirects signed-out visitors, but check again here, as the Next
  // page does. Row Level Security in Postgres is the final safeguard for the data.
  if (!locals.claims) {
    redirect(307, "/login");
  }

  const email = locals.claims.email;
  // The demo user, or anyone when DATA_SOURCE_SWITCH is off, always gets Supabase, whatever the cookie says.
  const dataSource = resolveDataSource(cookies.get(DATA_SOURCE_COOKIE), email);
  const records = dataSource === "json" ? getFromJson() : await getFromSupabase(locals.supabase);

  return {
    canSwitchSource: canSwitchDataSource(email),
    dataSource,
    // null when the user has no records yet; the page shows an empty state.
    series: toChartSeries(records),
    // The demo user doesn't see the owner's name in the heading.
    showOwnerName: !isDemoUser(email),
  };
};

export const actions = {
  // Stores the owner's choice of data source in a cookie. SvelteKit then re-runs `load`, so the page
  // re-renders from the new source. The counterpart of Next's setDataSource server action.
  setDataSource: async ({ request, locals, cookies }) => {
    // Re-check everything the toggle depends on; `load` ignores the cookie for anyone else as well.
    if (!locals.claims || !canSwitchDataSource(locals.claims.email)) return;

    const formData = await request.formData();
    const value = formData.get("dataSource") === "json" ? "json" : "supabase";
    // SvelteKit's defaults: httpOnly, and secure except on localhost.
    cookies.set(DATA_SOURCE_COOKIE, value, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  },
} satisfies Actions;
