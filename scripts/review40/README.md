# Build Review 40 · Local evidence

Use Node 24 with MUTTS-Crawl at 78651e2. The downloadable archive contains the proposal, its data and a patch for the game, tests and design guide. On a clean checkout, extract the archive into the checkout root and apply the patch once with `git apply --check review40.patch && git apply review40.patch`. Skip that step in the working proposal. Install the project dependencies with `npm ci`. No publication is involved.

## Read the supplied results

```sh
node scripts/review40/compare.mjs
node scripts/review40/stats.mjs old final mute repeat first
```

Each line in a trial file is one fight. Match by index `i`. Indices 0–511 cover eight starting partnerships against all 64 Basic Foe archetypes. Indices 512–1023 cover 64 player archetypes with eight draws each, each given the first 100 BP Independent Reward. Both cohorts use the same Basic Foe generator. See `run.mjs` for seed and pairing rules. Compare outcomes within a cohort.

- `old` uses the previous companion generator. `final` uses the proposal.
- `mute` keeps the revised body, Flaws, Shared purchases and other party members. It passes on the evaluated Independent’s defining response.
- `repeat` uses the 369 revised cases with Charges. It can choose a paid repeat if no suitable free use is available. The repeats field counts these attempts. The paid field counts AP lost from critical failures on free declarations.
- `first` archives 768 runs from the intermediate proposal. The current source generates the final proposal. The first revision is included only as historical evidence.

The shared decision policy comes from Review 12. The harness in `sim.mjs` prioritizes the first suitable free response with the right side, timing and target. On odd indices it attempts adjacent deployment if the body permits it. The helped field counts direct effects. It checks actual healing, Boon and Bane changes and the difference in effective Damage when omitting a single Support or Defend adjustment. A change in dice consumption can affect later events. See the [review](../../docs/BUILD-REVIEW-40.md) for interpretation.

## Reproduce the proposal

The following commands write new measurements in the same locations as the archived results. Save a separate copy before regenerating if comparing runs. The runner accepts a variant, starting index, stride and exclusive end.

```sh
set -e
mkdir -p .artifacts/review40
node scripts/review40/audit.mjs > .artifacts/review40/audit.json
for arm in old final mute
do
  for n in 0 1 2
  do
    node scripts/review40/run.mjs "$arm" "$n" 3 768 > ".artifacts/review40/$arm.$n"
  done
  node scripts/review40/run.mjs "$arm" 768 1 1024 > ".artifacts/review40/$arm.extra"
done
for n in 0 1 2
do
  node scripts/review40/run.mjs repeat "$n" 3 1024 > ".artifacts/review40/repeat.$n"
done
node scripts/review40/compare.mjs
node scripts/review40/stats.mjs old final mute repeat
```

## Game and display checks

Use an installed Chromium executable or set CHROMIUM_PATH. The standalone UI check reads the production build. The report builder uses Pandoc and the local Review 38 stylesheet. Its checker exercises the two selectors and all 1,600 examples at 390 CSS pixels and writes the printable PDF.

```sh
export CHROMIUM_PATH=/usr/bin/chromium
npm run check
node --test --test-isolation=none tests/partners.test.ts
npm test
npm run build
npm run test:browser
npm run test:playable
node scripts/review40/ui.mjs
pandoc -f gfm -t html5 --wrap=none docs/BUILD-REVIEW-40.md | node scripts/review40/report.mjs
node scripts/review40/check.mjs
```

Adapted from MUTTS by Chad Bearsmith, including Independent Skills, Trigger Events and Flaw Rules, under CC BY-NC-SA 4.0. See the [rules source](https://github.com/Chad-Bearsmith/MUTTS-Companion/tree/20940721ed334145e467c201f1e524a335205665).
