import { redirect } from "@sveltejs/kit";

// There's no home page. Signed-out visitors never get here: hooks.server.ts sends them to /login first.
export const load = () => {
  redirect(307, "/sleep-data");
};
