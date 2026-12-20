# Development

## Prerequisites

### Secrets from 1Password

There are no `.env` files. `npm run dev` runs through [`op run`](https://www.1password.dev/cli/secrets-environment-variables), which loads secrets from a 1Password Environment into the dev server's environment. `env.example` lists every name.

1. Install the 1Password CLI (`brew install 1password-cli`) and turn on **Settings → Developer → Integrate with 1Password CLI** in the 1Password app.
2. Sign in once with `op signin`.
3. Export the two Environment IDs in your shell profile (for example `~/.zshrc`). Find each ID under **Developer → View Environments → View environment → Manage environment → Copy environment ID**.

   ```bash
   export OP_ENV_LOCAL=…   # resmed-local: the local Supabase stack
   export OP_ENV_PROD=…    # resmed-production: the hosted project
   ```

   nextjs-resmed-dashboard uses the same two Environments.

To check that an Environment holds every name in `env.example`, run:

```bash
npm run env:check          # resmed-local
npm run env:check -- prod  # resmed-production
```

It prints `set` or `MISSING` for each name, never a value, and fails if a required name is missing. Names marked `# optional` in `env.example` are reported but don't fail the check.

`dev`, `db:seed` and `db:seed:demo` use `resmed-local`. `db:seed:prod` uses `resmed-production`. `op run` masks secret values in their output. `npm run dev:noenv` starts the dev server without 1Password, using only your shell's environment.

`npm run build` doesn't call `op` and needs no env vars: SvelteKit reads them at runtime (see `src/env.ts`). On Vercel they're the project's env vars, synced from `resmed-production`.

### Sentry environments

Browser and server events use Vite's mode as their Sentry environment. Local `vite dev` events are tagged `development`; production builds are tagged `production`.

### Local Supabase

Local development runs against a local Supabase stack, which runs in Docker. It's the same stack nextjs-resmed-dashboard uses (see [Files shared with nextjs-resmed-dashboard](#files-shared-with-nextjs-resmed-dashboard)). Before running `npm run dev`, `npm run db:seed` or `npm run db:test`:

1. Start Docker Desktop (or another Docker runtime).
2. Start Supabase:

   ```bash
   npx supabase start
   ```

Stop it with `npx supabase stop` when you're done. `npm run db:seed:prod` writes to the hosted project, so it doesn't need Docker.

## Updating sleep data

The dashboard reads sleep data from the `sleep_records` table in Supabase. The JSON files in `data/monthlySleepRecords/` hold a copy of every night, and the seed script loads them into the database. Adding new myAir data takes two steps: save it to JSON, then seed it.

### 1. Save the myAir data to JSON

1. Log in to [myAir](https://myair.resmed.com/history)
2. Open DevTools → Network tab
3. Navigate to the sleep history page
4. Find the GraphQL response containing `sleepRecords` (filter by `graphql`)
5. Right-click → **Copy Response**
6. In your terminal, run:

   ```bash
   ./scripts/update-data.sh
   ```

   It reads your clipboard, splits the records by month, strips unused fields, and writes `data/monthlySleepRecords/YYYY-MM.json`, overwriting the files for those months. You'll see output like:

   ```bash
   Wrote 2 file(s) (41 total records):
     2026-05.json  (20 records)
     2026-06.json  (21 records)
   ```

   If you don't have a clipboard utility (`pbpaste`, `xclip`, or `wl-paste`), save the response manually:

   ```bash
   cat > /tmp/myair.json
   # (paste the JSON here, then press Ctrl+D to finish)
   node scripts/process-data.mjs /tmp/myair.json
   ```

### 2. Load the data into Supabase

```bash
npm run db:seed
```

This signs in as `SUPABASE_OWNER_EMAIL` and upserts every record from the JSON files. Nights already in the database are updated and new nights are added. Nothing is deleted, so it's safe to run again. The script stops with an error if any row is rejected or not written.

`npm run db:seed` writes to the local project in `resmed-local`, which must be running (see [Prerequisites](#prerequisites)). To update the hosted project, run:

```bash
npm run db:seed:prod
```

This reads the Supabase URL and publishable key (the seed script accepts the `NEXT_PUBLIC_*` or the `PUBLIC_*` names), `SUPABASE_OWNER_EMAIL` and `SUPABASE_OWNER_PASSWORD` from the `resmed-production` Environment, which holds the hosted project's values and the owner account in that project.

Reload `/sleep-data` to see the new nights. You don't need to rebuild or redeploy the app.

If demo mode is on, run `npm run db:seed:demo` as well. It moves the demo's 730-night window forward to include the new data.

### 3. Commit the JSON files

Create a branch, commit the changed files in `data/monthlySleepRecords/`, push, and open a PR. Copy them to nextjs-resmed-dashboard as well (see [Files shared with nextjs-resmed-dashboard](#files-shared-with-nextjs-resmed-dashboard)). The JSON files are what you rebuild the database from, for example after `npx supabase db reset`.

## Files shared with nextjs-resmed-dashboard

The two dashboards use the same data and the same Supabase project, so some files are kept identical in both repos:

- `data/monthlySleepRecords/`
- `scripts/` (`process-data.mjs`, `update-data.sh`, `seed-supabase.mjs`, `demo-scenarios.mjs`, `check-env.sh`, `check-shared.sh`)
- `supabase/` (`config.toml`, `.gitignore`, `migrations/`, `tests/`)
- `src/lib/supabase/database.types.ts`

`supabase/config.toml` has the same `project_id` in both repos, so they share one local Docker stack. The Next repo formats these files with oxfmt, so `.prettierignore` skips them here.

To regenerate `database.types.ts` after a migration, run `npm run db:types && npm run fmt` in nextjs-resmed-dashboard and copy the file here. This repo has no `db:types`, because the generated file must match Next's oxfmt formatting byte for byte.

After changing any of them, copy the changed files to the other repo, and commit them in both. Then check that the repos match:

```bash
npm run check:shared
```

It compares this repo with `../nextjs-resmed-dashboard` (or the path you pass after `--`), lists every difference, and fails if there are any.

## Available scripts

| Command                                   | Description                                                  |
| ----------------------------------------- | ------------------------------------------------------------ |
| `npm run dev`                             | Start dev server on port 3031, with secrets from 1Password   |
| `npm run dev:noenv`                       | Start dev server without 1Password                           |
| `npm run env:check [-- prod]`             | Check the 1Password Environment has every `env.example` name |
| `npm run check:shared`                    | Check the shared files match nextjs-resmed-dashboard         |
| `npm run build`                           | Vercel build (no env vars needed)                            |
| `npm run lint`                            | Run eslint                                                   |
| `npm run format`                          | Format with prettier                                         |
| `npm run format:check`                    | Check formatting with prettier                               |
| `npm run check`                           | TypeScript type-check                                        |
| `npm run preview`                         | Serve the production build                                   |
| `./scripts/update-data.sh`                | Read clipboard, process, and write sleep data (macOS/Linux)  |
| `node scripts/process-data.mjs --help`    | Data processing script help                                  |
| `node scripts/process-data.mjs --migrate` | Convert all existing files to current format                 |
| `npm run db:seed`                         | Load the sleep JSON into Supabase as the owner               |
| `npm run db:seed:demo`                    | Reload the demo user's 730 most recent nights                |
| `npm run db:seed:prod`                    | Load the sleep JSON into the hosted Supabase project         |
| `npm run db:test`                         | Run the pgTAP database tests                                 |

## Database tests

`npm run db:test` runs the pgTAP tests in `supabase/tests/` against the local database. They cover the Row Level Security policies, the demo account protection and the table's checks. Each test runs in a transaction that is rolled back, so it leaves your data unchanged. Supabase must be running (`npx supabase start`). The tests are shared with nextjs-resmed-dashboard, so running them from either repo is enough.

## Demo mode

Demo mode adds a **Try the demo** button to `/login`. It signs visitors in as a shared demo user, which has its own copy of 730 recent nights. Row Level Security keeps the demo user away from the owner's data.

1. In the `resmed-local` Environment, set `DEMO_MODE=true`, `SUPABASE_DEMO_EMAIL` and `SUPABASE_DEMO_PASSWORD`. `src/env.ts` declares them private, so they stay on the server and never reach the browser. For the hosted app, set them in the Vercel project's env vars.
2. Create the demo user in Studio under **Authentication → Users → Add user**, using that email and password. `npx supabase db reset` deletes all users, so repeat this after every reset.
3. Run `npm run db:seed:demo` to load the demo data. Run it again at any time to restore the data.

`DEMO_MODE` is read at runtime, not at build time, so turning demo mode on or off needs a server restart, not a rebuild. Turning it off also signs out any demo sessions that are still open (`src/hooks.server.ts`): their next request goes to `/login`.

Visitors share the demo account, so the migration `protect_demo_user` stops anyone from changing its password, email or phone. That migration names the account `demo@example.com`, so keep `SUPABASE_DEMO_EMAIL` set to that address. Visitors can still change the demo's sleep records; `npm run db:seed:demo` restores them.

nextjs-resmed-dashboard has the same demo mode, with the same login actions and messages.

## Data source switch

When `/sleep-data` is open, the owner can switch between **Supabase** and the **JSON** files in `data/monthlySleepRecords` with the **Data Source** toggle in the controls row. That's useful to check the JSON before seeding it, or to compare the two. A **JSON** badge in the heading shows when the JSON is in use.

- Set `DATA_SOURCE_SWITCH=true` to show the toggle. It's private and read at runtime (see `src/env.ts`), so a change needs a restart, not a rebuild. When it's off, the app always uses Supabase.
- The choice is stored in an HTTP-only `data-source` cookie, so the server renders the first paint from the right source. The `setDataSource` form action in `src/routes/sleep-data/+page.server.ts` sets it, and SvelteKit then re-runs `load`.
- Login is always required. The JSON holds the owner's real nights, so the demo user never sees the toggle, and the server ignores the cookie for them: the action refuses to set it, and `load` uses Supabase whatever the cookie says.
- `getFromJson()` in `src/lib/server/data.ts` loads the files with `import.meta.glob`, so Vite bundles them into the server function and Vercel needs no file tracing. Being under `src/lib/server/`, they can't reach the browser.
- nextjs-resmed-dashboard has the same switch, built with a server action.
