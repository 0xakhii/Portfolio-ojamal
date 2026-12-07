#!/usr/bin/env bash
# Build every project for the browser. Extra args (e.g. --test, --debug) are passed through.
set -euo pipefail
cd "$(dirname "$0")/.."
shopt -s nullglob
ok=0
for script in projects/*/build-browser.sh; do
  dir="$(basename "$(dirname "$script")")"
  [[ "$dir" == _* ]] && continue
  "$script" "$@"; ok=$((ok + 1))
done
[ "$ok" -gt 0 ] || { echo "no projects built" >&2; exit 1; }
echo "built $ok project(s)"
