#!/usr/bin/env bash
# Check that the files shared by nextjs-resmed-dashboard and svelte-resmed-dashboard are identical.
# Prints each difference and exits 1 if there are any. Run it before committing data, scripts or migrations.
# Usage: scripts/check-shared.sh [path-to-sibling-repo]
#   The default sibling is ../svelte-resmed-dashboard from the Next repo, and ../nextjs-resmed-dashboard from the Svelte repo.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f next.config.ts ]; then
  default_sibling=../svelte-resmed-dashboard
else
  default_sibling=../nextjs-resmed-dashboard
fi
sibling="${1:-$default_sibling}"
if [ ! -d "$sibling" ]; then
  echo "Sibling repo not found: $sibling" >&2
  echo "Usage: $0 [path-to-sibling-repo]" >&2
  exit 2
fi

# Keep this list the same in both repos (this file is shared too).
shared=(
  data/monthlySleepRecords
  scripts/check-env.sh
  scripts/check-shared.sh
  scripts/demo-scenarios.mjs
  scripts/process-data.mjs
  scripts/seed-supabase.mjs
  scripts/update-data.sh
  src/lib/supabase/database.types.ts
  supabase/.gitignore
  supabase/config.toml
  supabase/migrations
  supabase/tests
)

status=0
for p in "${shared[@]}"; do
  if [ ! -e "$p" ] && [ ! -e "$sibling/$p" ]; then
    echo "missing in both: $p"
    status=1
  elif ! diff -rq "$p" "$sibling/$p"; then
    status=1
  fi
done

if [ "$status" -eq 0 ]; then
  echo "Shared files match $sibling."
else
  echo "Shared files differ from $sibling. Copy the changed files across, then run this again." >&2
fi
exit "$status"
