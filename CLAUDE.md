# svelte-resmed-dashboard

## What this is

A personal dashboard of ResMed myAir CPAP sleep data: SvelteKit 3 + Svelte 5 (runes), layerchart 2, Tailwind v4, flowbite-svelte. It builds to a fully prerendered static site, which is deployed to S3. There is no backend; the data is JSON committed to the repo.

## Commands

```bash
npm run dev            # Vite dev server on port 3031, secrets from 1Password (op run)
npm run dev:noenv      # same, without 1Password
npm run check          # svelte-kit sync + svelte-check (types)
npm run lint           # eslint
npm run format:check   # prettier --check (npm run format to write)
npm run build          # static build to dist/ (prerenders every page)
npm run preview        # serve the build
```

There are no tests. CI (`.github/workflows/ci.yml`) runs `npm ci`, then check → lint → format:check → build on PRs and on pushes to main. Run the same four before you call a change done.

SvelteKit 3 refuses to start a second dev server for the same project. If one is already running on 3031, curl it rather than starting another.

## SvelteKit 3 specifics

- Kit options go in `sveltekit({...})` in `vite.config.ts`, flattened, with no `kit:` key.
- Use the `#lib` alias, not `$lib`. Import with a `.js` suffix: `import { ticksEvery } from "#lib/ticks.js"`.
- `$app/environment` is now `$app/env`.
- `tsconfig.json` extends `$app/tsconfig`, which is generated into `node_modules/$app/`.
- A route's `PageData` is typed only from its own `+page.ts`. A re-exported `load` loses its types.
- `src/routes/+layout.ts` sets `prerender = true` and `trailingSlash = "always"`.

## Data flow

1. **Loader:** `src/routes/sleep-data/+page.ts` uses `import.meta.glob(..., { query: "?url" })` to turn every monthly JSON file into a URL, fetches them all, and concatenates them in filename order (oldest first).
2. **Series:** each `SleepRecord` (`src/lib/types.ts`) becomes five `ChartData { group, date, value }` series. `totalUsage` is in **minutes**, and the Hours chart formats it as hours.
3. **Page:** `src/routes/sleep-data/+page.svelte` filters by the date-range preset or custom range and computes a 7-day moving average (trailing mean, then a small `d3-array` `blur`). It renders one `MyChart` per tab.

## Chart (`src/routes/sleep-data/my-chart.svelte`)

It's built on layerchart's simplified `<BarChart>` and configured through `props={{ bars, xAxis, yAxis }}` and `annotations`. Snippets are used only for the moving-average `Spline` and the custom tooltip. Keep `BarChart` props sorted alphabetically.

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

- **Git:** work on a branch and open a PR; main is merged with merge commits. Commit messages follow Conventional Commits (`feat:`, `fix:`, `chore(deps):`, `refactor:`, `docs:`, `ci:`).
- **Work on a branch, never on `main`.**
- **Claude never pushes, merges, or opens PRs.**
- **Dependency changes get their own commit.**
