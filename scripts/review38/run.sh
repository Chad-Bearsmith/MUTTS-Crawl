#!/usr/bin/env bash
# From a checkout of 588ca6d with the study bundle extracted.
set -euo pipefail
d=.artifacts/review38
s=scripts/review38
mkdir -p "$d"
workers() {
  local module=$1 output=$2 id i
  local -a pids=()
  shift 2
  for i in 0 1 2; do
    node "$s/$module.mjs" "$i" "$@" > "$d/$output-$i.jsonl" &
    pids+=("$!")
  done
  for id in "${pids[@]}"; do wait "$id"; done
}
workers evidence loss
for v in 1 2 3 4; do
  workers pairs "v$v" "$v"
  node "$s/stats.mjs" "$v" > "$d/summary$v.json"
done
workers broader broad collect
workers broader held compare
workers broader updated updated
workers broader extra extra
workers broader validate validate
workers recovery safety
workers treatment stack
for module in cleanse journeys proof later; do
  node "$s/$module.mjs" > "$d/$module.json"
done
node --test --test-isolation=none tests/{journey,spoils,triggered-flaws,condition-effects,combat,combat-results,encounters,enemy,party,packages,starters,downtime,flee,rewards,runtime}.test.ts > "$d/rules.log"
node "$s/audit.mjs" > "$d/final.json"
pandoc -f gfm -t html5 --wrap=none docs/BUILD-REVIEW-38.md | node "$s/report.mjs"
tail -8 "$d/rules.log"
