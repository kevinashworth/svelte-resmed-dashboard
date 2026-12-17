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

`op run` masks secret values in the output. `npm run dev:noenv` starts the dev server without 1Password, using only your shell's environment.

## Updating sleep data

When you have new myAir data to add to the dashboard:

1. Log in to [myAir](https://myair.resmed.com/history)
2. Open DevTools → Network tab
3. Navigate to the sleep history page
4. Find the GraphQL response containing `sleepRecords` (filter by `graphql`)
5. Right-click → **Copy Response**
6. In your terminal, run:

   ```bash
   ./scripts/update-data.sh
   ```

   That's it — it reads your clipboard and processes the data.

   If you don't have a clipboard utility (`pbpaste`, `xclip`, or `wl-paste`), save manually:

   ```bash
   cat > /tmp/myair.json
   # (paste the JSON here, then press Ctrl+D to finish)
   node scripts/process-data.mjs /tmp/myair.json
   ```

   You'll see output like:

   ```bash
   Wrote 2 file(s) (41 total records):
     2026-05.json  (20 records)
     2026-06.json  (21 records)
   ```

7. The script extracts the records, splits them by month, strips unused fields, and writes to `data/monthlySleepRecords/YYYY-MM.json` (overwriting existing files for those months)
8. Verify the build, then create a branch, commit, push, and open a PR. Copy the JSON files to nextjs-resmed-dashboard as well (see [Files shared with nextjs-resmed-dashboard](#files-shared-with-nextjs-resmed-dashboard)).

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
| `npm run build`                           | Production build                                             |
| `npm run lint`                            | Run eslint                                                   |
| `npm run format`                          | Format with prettier                                         |
| `npm run check`                           | TypeScript type-check                                        |
| `./scripts/update-data.sh`                | Read clipboard, process, and write sleep data (macOS/Linux)  |
| `node scripts/process-data.mjs --help`    | Data processing script help                                  |
| `node scripts/process-data.mjs --migrate` | Convert all existing files to current format                 |
| `npm run db:seed`                         | Load the sleep JSON into Supabase as the owner               |
| `npm run db:seed:demo`                    | Reload the demo user's 730 most recent nights                |
| `npm run db:seed:prod`                    | Load the sleep JSON into the hosted Supabase project         |
| `npm run db:test`                         | Run the pgTAP database tests                                 |
