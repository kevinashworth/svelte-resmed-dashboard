import { redirect } from "@sveltejs/kit";

import { getFromSupabase, toChartSeries } from "#lib/server/data.js";
import { isDemoUser } from "#lib/server/demo.js";

import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  // hooks.server.ts already redirects signed-out visitors, but check again here, as the Next
  // page does. Row Level Security in Postgres is the final safeguard for the data.
  if (!locals.claims) {
    redirect(307, "/login");
  }

  const records = await getFromSupabase(locals.supabase);

  return {
    // null when the user has no records yet; the page shows an empty state.
    series: toChartSeries(records),
    // The demo user doesn't see the owner's name in the heading.
    showOwnerName: !isDemoUser(locals.claims.email),
  };
};
