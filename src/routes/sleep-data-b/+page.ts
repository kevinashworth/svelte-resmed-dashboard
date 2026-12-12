import type { PageLoad } from "./$types";
import { loadSleepData } from "#lib/sleep-data.js";

// Same data as /sleep-data (version A); only the chart implementation differs.
export const load: PageLoad = ({ fetch }) => loadSleepData(fetch);
