#!/usr/bin/env bash
# Rebuild the measurements from the frozen Review 38 seed and loss records.
set -eu
dir=.artifacts/review39
mkdir -p "$dir"
cohort() {
  local study="$1" output="$2"
  shift 2
  local -a children=()
  local i child
  for i in 0 1 2; do
    node "scripts/review39/$study.mjs" "$i" "$@" > "$dir/$output-$i.jsonl" &
    children+=("$!")
  done
  for child in "${children[@]}"; do wait "$child"; done
}
cohort players p2
cohort foes e2 joint
cohort exploit target
node scripts/review39/catalog.mjs > "$dir/catalog.jsonl"
node scripts/review39/routes.mjs > "$dir/routes.json"
node scripts/review39/audit.mjs > "$dir/results.json"
cat "$dir/results.json"
