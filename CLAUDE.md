# svelte-resmed-dashboard

## What this is

A personal dashboard of ResMed myAir CPAP sleep data: SvelteKit 3 + Svelte 5 (runes), layerchart 2, Tailwind v4, flowbite-svelte. It's server-rendered on Vercel (`@sveltejs/adapter-vercel`), with Supabase auth and Row Level Security. The sleep data is in Supabase; `data/monthlySleepRecords/*.json` is the copy the seed script loads, and the owner can also view it directly (the data source switch). The old static site on S3 is frozen at its last build: nothing deploys to it any more.

## Commands

```bash
npm run dev            # Vite dev server on port 3031, secrets from 1Password (op run)
npm run dev:noenv      # same, without 1Password
npm run check          # svelte-kit sync + svelte-check (types)
npm run lint           # eslint
npm run format:check   # prettier --check (npm run format to write)
npm run build          # Vercel build to .vercel/output (needs no env vars)
npm run preview        # serve the build
```

There are no tests. CI (`.github/workflows/ci.yml`) runs `npm ci`, then check → lint → format:check → build on PRs and on pushes to main. Run the same four before you call a change done.

SvelteKit 3 refuses to start a second dev server for the same project. If one is already running on 3031, curl it rather than starting another.

## SvelteKit 3 specifics

- Kit options go in `sveltekit({...})` in `vite.config.ts`, flattened, with no `kit:` key.
- Use the `#lib` alias, not `$lib`. Import with a `.js` suffix: `import { ticksEvery } from "#lib/ticks.js"`.
- `$app/environment` is now `$app/env`.
- `tsconfig.json` extends `$app/tsconfig`, which is generated into `node_modules/$app/`.
- A route's `PageData` is typed only from its own `+page.ts` or `+page.server.ts`. A re-exported `load` loses its types.
- `Handle` is imported from `@sveltejs/kit/hooks`, not `@sveltejs/kit`.
- **Env vars:** there is no `$env/dynamic/*`. Variables are declared in `src/env.ts` and imported from `$app/env/public` or `$app/env/private`. The comment at the top of `src/env.ts` explains why every variable is optional and how the build runs without them.
- **Secrets on disk:** in dev, Kit writes the values of the `src/env.ts` variables into `.svelte-kit/generated/dev/env/` (gitignored). Don't search or read that directory.

## Data flow

1. **Auth:** `src/hooks.server.ts` creates a Supabase server client per request (`locals.supabase`), verifies the session with `getClaims()` (`locals.claims`), sends signed-out visitors to `/login` and returns a 503 if Supabase is unreachable. `/login` has the `signIn`, `demo` and `signOut` form actions; `/` redirects to `/sleep-data`.
   **Loader:** `src/routes/sleep-data/+page.server.ts` re-checks `locals.claims`, then loads from one of two backends in `src/lib/server/data.ts`: `getFromSupabase()` reads the user's rows in pages of 1,000 (RLS limits them to that user), and `getFromJson()` reads `data/monthlySleepRecords` through `import.meta.glob`. `toChartSeries()` builds the series from either. Nothing under `src/lib/server/` can reach the browser.
   **Data source switch:** with `DATA_SOURCE_SWITCH=true`, the owner picks the source with a toggle that posts the `setDataSource` action, which sets a `data-source` cookie. `resolveDataSource()` (`src/lib/server/data-source.ts`) ignores the cookie for the demo user, who always gets Supabase. See DEVELOPMENT.md → Data source switch.
2. **Series:** `toChartSeries()` turns each `SleepRecord` (`src/lib/types.ts`) into a `ChartSeries`: one `ChartData { date, value }` series per tab key (`events`, `hours`, `leak`, `mask`, `score`), the four score components under `scoreBreakdown`, plus `oldestDate`/`newestDate` as YYYY-MM-DD. `totalUsage` is in **minutes**, and the Hours chart formats it as hours.
3. **Page:** `src/routes/sleep-data/+page.svelte` filters by the preset (`presetRange()`, `src/lib/date-range.ts`) or a custom range and computes a trailing 7-night mean (`movingAverage()`, `src/lib/moving-average.ts`). It renders one `MyChart` per tab, and `BreakdownChart` (`breakdown-chart.svelte`, the components stacked) on the Breakdown tab.

## Keeping the two apps the same

This app and nextjs-resmed-dashboard show the same data with the same features; only the framework differs. Two kinds of files tie them together:

- **Byte-identical shared files:** `data/monthlySleepRecords/`, most of `scripts/`, `supabase/` and `src/lib/supabase/database.types.ts`. DEVELOPMENT.md → Files shared lists them. After changing one, copy it to the other repo and run `npm run check:shared`, which fails on any difference.
- **Mirrored logic** (the same code apart from import paths; `types.ts` also has a few app-specific types): `src/lib/types.ts`, `moving-average.ts`, `date-range.ts`, `format.ts`, `storage.ts` and `constants.ts`. Both apps draw the same lines, pick the same ranges and format the same tooltips because of them. Change them in both repos; `check:shared` doesn't cover them.

## Chart (`src/routes/sleep-data/my-chart.svelte`)

It's built on layerchart's simplified `<BarChart>`, or `<AreaChart>` when the Area/Columns toggle (`chartType`) is on Area, and configured through `props={{ bars, xAxis, yAxis }}` and `annotations`. Snippets are used only for the moving-average `Spline` and the custom tooltip. Keep `BarChart` props sorted alphabetically.

Non-obvious behaviour that the current code depends on:

- **Tooltip rows:** a layerchart mark with its own `data` adds those rows to the chart's `flatData`, which the tooltip hit-tests. Give the `Spline` its own data and the tooltip can snap to moving-average rows and show values like `7hrs 35.1234mins`. Instead, `withMovingAverage()` (`src/lib/chart-rows.ts`) puts the moving average on each bar row as `ma`, and the line is drawn with `<Spline y="ma">`.
- **Ticks:** `yTicks` come from `ticksEvery(step)` (`src/lib/ticks.ts`), which gives a fixed step from 0 and doubles the step when there would be more than 10 ticks. `yNice={false}` stops the domain rounding up to an empty band. Grid lines come from `yAxis.grid: true`, so every tick has one; the chart-level `grid` is off.
- **Axis labels:** the axis's automatic label format is based on its default tick density, not on the ticks you pass, so pass an explicit `axisFormatFn` per chart (e.g. `toFixed(0)`). Otherwise labels like `2.0` appear.
- **Bars:** `strokeWidth: 0` on the bars, otherwise BarChart draws a dark outline.
- **Dates:** formatted with `Intl.DateTimeFormat("en-US", ...)`, pinned to `en-US` on purpose.

## Tailwind v4 / CSS (`src/app.css`)

- **Sources:** Tailwind scans only `@source "../node_modules/flowbite-svelte/dist/tabs"`, because only `Tabs` and `TabItem` are used. If you use another flowbite-svelte component, add its `dist/<component>` directory. An `@source` that points at a path that doesn't exist silently generates thousands of rules. It doesn't error, so check the CSS size after changing sources. layerchart ships its own styles and needs no `@source`.
- **Theme variables:** Tailwind outputs `@theme` variables only when a scanned class uses them. layerchart reads `--color-surface-content`, `--color-surface-100` and `--color-primary` at runtime, with fallbacks. To set those for the charts, define them in `:root`, not `@theme`.
- **Class sorting:** `.prettierrc` sets `tailwindStylesheet: "./src/app.css"`, so prettier-plugin-tailwindcss knows the theme colors (`primary-*`, `accent-*`, `hours`, `events`, …) and sorts them correctly.

## Git workflow / conventions

- Commit messages follow Conventional Commits (e.g. `feat:`, `fix:`, `chore(deps):`, `refactor:`, `docs:`, `ci:`).
- **Work on a branch, never on `main`.**
- **Claude never pushes, merges, or opens PRs.**
- **Dependency changes get their own commit.**
