#!/usr/bin/env bash
# Run from the repository root on the reviewed revision using Node 24 and Pandoc.
set -eu -o pipefail
d=.artifacts/review37
mkdir -p "$d"
for v in 3 4 5; do
  node scripts/review37/integrity.mjs "$v" 256 > "$d/integrity$v.json"
done
for sample in 1-0 2-0 3-0 3-1 4-0 4-1 4-2 5-0 5-1 5-2; do
  v=${sample%-*}
  f=${sample#*-}
  pids=()
  for i in 0 1 2; do
    node scripts/review37/trials.mjs "$v" "$f" "$i" 3 > "$d/v$sample-$i.jsonl" &
    pids+=("$!")
  done
  for id in "${pids[@]}"; do wait "$id"; done
  node scripts/review37/results.mjs "$v" "$f" > "$d/summary$sample.json"
done
node scripts/review37/personal-check.mjs > "$d/personal.json"
node scripts/review37/journeys.mjs > "$d/journeys.json"
for f in 0 1 2; do
  node scripts/review37/rematch.mjs "$f" > "$d/return-$f.jsonl"
  node scripts/review37/transfer.mjs "$f" > "$d/new-$f.jsonl"
done
node scripts/review37/aggregate.mjs > "$d/final.json"
node --test --test-isolation=none tests/{journey,spoils,triggered-flaws,condition-effects,combat,combat-results,encounters,enemy,party,packages,starters,downtime,flee,rewards,runtime}.test.ts > "$d/rules.log"
pandoc -f gfm -t html5 --wrap=none docs/BUILD-REVIEW-37.md | node scripts/review37/report.mjs "$d"
