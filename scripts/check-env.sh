#!/usr/bin/env bash
# Report which names in env.example are set in a 1Password Environment. Prints names only, never values.
# A name whose line ends in "# optional" is reported but doesn't fail the check.
# Usage: scripts/check-env.sh [local|prod]   (default: local)
set -euo pipefail
cd "$(dirname "$0")/.."

case "${1:-local}" in
  local) env_id="${OP_ENV_LOCAL:?set OP_ENV_LOCAL}" ;;
  prod) env_id="${OP_ENV_PROD:?set OP_ENV_PROD}" ;;
  *) echo "Usage: $0 [local|prod]" >&2; exit 2 ;;
esac

required=$(sed -nE 's/^([A-Z0-9_]+)=[[:space:]]*$/\1/p' env.example)
optional=$(sed -nE 's/^([A-Z0-9_]+)=[[:space:]]*#[[:space:]]*optional.*$/\1/p' env.example)

op run --environment "$env_id" -- bash -c '
  status=0
  for v in $1; do
    if [ -n "${!v:-}" ]; then echo "set      $v"; else echo "MISSING  $v"; status=1; fi
  done
  for v in $2; do
    if [ -n "${!v:-}" ]; then echo "set      $v (optional)"; else echo "missing  $v (optional)"; fi
  done
  exit $status
' check-env "$required" "$optional"
