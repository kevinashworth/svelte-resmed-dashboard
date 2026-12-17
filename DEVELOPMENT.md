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

7. The script extracts the records, splits them by month, strips unused fields, and writes to `src/data/monthlySleepRecords/YYYY-MM.json` (overwriting existing files for those months)
8. Verify the build, then create a branch, commit, push, and open a PR.

## Available scripts

| Command                                   | Description                                                  |
| ----------------------------------------- | ------------------------------------------------------------ |
| `npm run dev`                             | Start dev server on port 3031, with secrets from 1Password   |
| `npm run dev:noenv`                       | Start dev server without 1Password                           |
| `npm run env:check [-- prod]`             | Check the 1Password Environment has every `env.example` name |
| `npm run build`                           | Production build                                             |
| `npm run lint`                            | Run eslint                                                   |
| `npm run format`                          | Format with prettier                                         |
| `npm run check`                           | TypeScript type-check                                        |
| `./scripts/update-data.sh`                | Read clipboard, process, and write sleep data (macOS/Linux)  |
| `node scripts/process-data.mjs --help`    | Data processing script help                                  |
| `node scripts/process-data.mjs --migrate` | Convert all existing files to current format                 |
