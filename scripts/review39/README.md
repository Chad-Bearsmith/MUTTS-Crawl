# Player Consequences and Enemy Flaws · Review 39

Playtest 0.8.24 updates new Journeys only. It adapts MUTTS by Chad Bearsmith, Death & Consequences, Enemy Rules and Creating Flaws, under CC BY-NC-SA 4.0. See [the design review](../../docs/BUILD-REVIEW-39.md).

The downloadable bundle assumes a clean [0.8.23 checkout](https://github.com/Chad-Bearsmith/MUTTS-Crawl/tree/588ca6d0fa99519e9be65672e2986e75abbf9c2c) and Node 24. Extract it into that checkout, including the hidden study data. Run `git apply --check review39.patch` and `git apply review39.patch` once to install the code and tests. The 0.8.24 game already includes these changes. In that checkout, use just the bundled study data under `.artifacts`. For a standalone game check without study data, run the test command and the Journey route check below.

## Recheck the results

Run from the game root with its dependencies installed.

```bash
npm run check
node --test --test-isolation=none tests/consequences.test.ts tests/review30.test.ts tests/spoils.test.ts
node scripts/review39/audit.mjs
node scripts/review39/routes.mjs
```

For the full game checks, run `npm test`, `npm run build` and `npm run test:browser`. Set CHROMIUM_PATH for a local Chromium if needed. To rerun every comparison using the frozen Review 38 inputs, run `bash scripts/review39/run.sh`. It uses three workers and takes several minutes. The pilot reuses measured trials from the first pass only for identical personal purchases. The reproduction script starts every simulation anew.

Pandoc and headless Chromium are optional. Regenerate the interactive review and print version with these commands.

```bash
pandoc -f gfm -t html5 --wrap=none docs/BUILD-REVIEW-39.md | node scripts/review39/report.mjs
node scripts/review39/check.mjs
```

## Scope of the evidence

- The replay boundary is the Journey generator. v10 opts into the new offers and standard Enemy budgets. Existing v9 and earlier Journeys retain their recorded generator behavior. Standalone historical fixtures and deliberate specialist designs stay on their original definitions.
- **players.mjs** evaluates 805 retained losses against five original designs plus 623 across two wider cohorts. Enemy definitions are fixed to isolate the player effect. All purchases are recompiled at each legal step down to Magnitude 5. A third field in each trial notes a detected change in roll, resolution or opening order. It is a lower bound. A changed decision or a different sequence can escape that measurement.
- **foes.mjs** compares 512 encounters per Basic package with the earlier standard generator, including unchanged Skills. The controlled player Builds use the Review 27 fixtures at 100, 125 and 150 power with zero, two and four real prize grants. In each loss the native offer is checked against the structured combat evidence and tested on a paired retry. The initial dice stream and the policy stay fixed within each pair. Divergence after a different decision is possible.
- **exploit.mjs** selects players whose Attack includes an exploitable type. The control omits that one matching weakness and retains funded Skills solely to measure the opening. Trials use different opponents per style and include only eligible typed vulnerabilities.
- **catalog.mjs** samples each style for each of 64 plans across 12 packages. Every purchase must balance, all growth starts at 5, and conditional penalties turn on after injury. These weighted styles are internal. The catalog deliberately balances them for inspection. Its proportions are unrelated to generated frequencies.
- **audit.mjs** verifies the first offers against rolls and the effect resolver. It then adds two more Flaws using the same evidence with different seeds, verifies existing Independent purchases and removes all three. This is a stress test. **routes.mjs** separately plays real defeat, save, cancel, survival, forfeiture, treatment and Rest commands. Only the full-price treatment and rare relief tests supply extra resources. The unit tests use a controlled near-defeat Rest.
- **stats.mjs** writes comparisons as [pairs, control wins, revised wins, changed winner]. p2 and e2 are final data. The narrative and observed counts are specific to this iteration. The total possible combination space remains open.
