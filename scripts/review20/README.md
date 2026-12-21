# Reproduce Build Review 20

All files in this directory are offline tools. The game does not import them.

## Check the evidence archive

From the extracted archive root run the following with Python 3 using its standard library. Keep assertions enabled. No game checkout is required for this step.

```sh
python3 scripts/review20/results.py raw regenerated
diff -r report regenerated
```

The script reads the original trial rows, verifies matched draws, character checkpoints, per-slot coverage, placement, recovery and route invariants, and rebuilds the CSVs, JSON summary and self-contained report. The report contains its own data, styles and controls. Command histories in `raw/town` are generated simulation saves. The summary check reads their lengths. Use the engine run below to regenerate fights and compare sampled full combat states.

## Regenerate from source

Use MUTTS-Crawl 0.8.12 at `f00e4c030a5c452362c2e1e33ad8e9e765fb4a50` with dependencies installed. The archive supplies the review scripts, including the two modified helpers under `scripts/`. Preserve those relative paths in a separate checkout. Tested on Node 24.22.3. Run from the repository root. Choose a fresh output directory. Most simulations skip files already present for resumption, so never reuse results after changing the engine or policy.

```sh
set -eu
R=../review20-results
node --test --test-isolation=none scripts/review20/policy.test.mjs tests/scaling.test.ts
node scripts/review20/earn.mjs "$R" take
node scripts/review20/projection.mjs "$R"
node scripts/review20/audit.mjs "$R"
for k in 0 1; do
    for phase in mid top; do
        node scripts/review20/study.mjs "$R" "$phase" "$k"
    done
    node scripts/review20/injury.mjs "$R" "$k"
done
for k in 0 1 2; do
    node scripts/review20/adjacent.mjs "$R" "$k"
done
for k in 2 3; do
    node scripts/review20/study.mjs "$R" late "$k" 0 1 take 16
done
node scripts/review20/study.mjs "$R" late 3 0 1 probe 16
for name in synergy followup routes placement; do
    node "scripts/review20/$name.mjs" "$R"
done
python3 scripts/review20/results.py "$R" "$R/report"
node scripts/review20/check.mjs "$R/report"
```

The last command needs Playwright Chromium. Set `CHROMIUM_PATH` to an installed Chromium executable if needed. It verifies the controls, scores, horizontal fit and offline operation at 360 and 1,100 px. Preview screenshots are local test output. Passing the prior Review 19 results directory as the second argument to `audit.mjs` also checks the 16 common party states. That optional check is independent of the regenerated tables.

## How to read the files

- `progression.csv` lists the last earned state per Journey. `earned-crossings.csv` records the first rested visit at or above each target. `audit.json` stores the encounter decks, earned crossing keys and the hypothetical Training inputs.
- `formations.csv` summarizes `trials.csv`. Each 64-draw formation uses all standard plans once per occupied slot. Deck 201 is reused across checkpoints. Deck 202 supplies a separate 64 draws for the synergy comparison. Shared players and rolls mean the outcomes are paired.
- In `code`, f means Foe, e means Elite and b means Boss. In the adjacent-tier comparisons, bf is the lower tier's Boss budget plus a lower Foe. The script asserts that the lead Build exactly equals the next tier's Foe. The proposed formation uses that Foe. At 150 and 200 the Boss plus Foe rows test an excluded combination.
- `arm=take` uses earned characters. `arm=probe` means additional hypothetical Training. An early loss has no non-End choice on a normal player turn. The raw `early` field counts Enemy attacks before the first action. Use the summary's early count or filter trials on zero `won` and zero `action` for losses before acting.
- `route-fights.csv` includes repeated identical fights across branches, marked by `cached`. The trial total counts one execution for each cache entry. `routes.csv` and `route-summary.csv` summarize completed branches. The separate `injury.csv` and `injury-summary.csv` compare recovery limits on the same wounds.
- `placement.csv` uses 256 map seeds per BP checkpoint. The `maps` columns count maps with at least one group, `multi20` counts maps with several groups, and `visit` counts groups under the dungeon cap. The `mixed` count includes the `adjacent` subset. The world figures for these last two fields use 20% per eligible replacement.
