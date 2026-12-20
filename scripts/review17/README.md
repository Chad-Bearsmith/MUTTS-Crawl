# Reproducing Build Review 17

Open MUTTS-Build-Review-17.html for the interactive comparison. The two tabs separate the expanded progression sample from the earlier earned characters. The rows are repeated simulations, with different policies applied to the same route.

## Rebuild the evidence tables

Use Python 3 from the root of the extracted archive. The scripts need no network or third-party Python packages.

```sh
python3 scripts/review17/analysis.py results reference
python3 scripts/review17/outcomes.py results baseline
python3 scripts/review17/report.py results comparison.html
```

The three stages cross-check the old routes against Review 16.5, join the opening and pacing trials, then prepare the report. The archive includes synthetic Journey files and engine test checkpoints. Keep these in the test environment. The offline study headers are deliberately rejected by the game.

## Read the rows

- results/evidence.csv contains nine policies on each of 992 visits. Join on cohort, seed, index, and k. The new cohort earned its purchases against 64 standard Enemy plans. The old cohort earned them against ten. Both face the full 64 in every route comparison.
- Index 2 is Flooded Belfry and 3 is Sunken Kiln. k is a zero-based visit within the sample at that entrance. The visit field is the underlying Journey cycle. The final Enemy seed is draw. Column a is its combat archetype.
- A is the unchanged 64-plan baseline. S lowers the stair budget only for two-fight dungeons. F and L use half and one-third Boss chances respectively. P includes S and the leading guardian’s first-turn preference. The report maps every combination.
- Group is the original three-way final-tier draw times two plus a second seeded binary draw. Groups below 4, 3 or 2 draw Bosses under the two-thirds, half and one-third policies. The second draw uses the isolated selector and cannot consume combat dice.
- Reached and cleared are 0 or 1. Acted is blank when the route ended on the stairs. First is the first combatant. Changed records whether the paced policy actually filtered at least one additional Attack Action. A filtered option need not have been the best choice. Stairs lists tiers attempted.
- results/pressure-*.json contains four paired diagnostics on each of 124 one-fight routes. The final confirmation set, results/followup-*.json, uses 128 later visits. Neither set is added to the main 992.
- results/audit.json records the two 64-plan rosters, examples and construction checks. The verification folder contains the completed test logs.

## Repeat the engine checks

The engine uses the local Review 17 candidate based on af9ef98 with the previous review tools. The archive contains candidate.patch for tracked game and test changes, new source and tests under src and tests, and the additional review scripts. It omits game art, browser installations and node_modules. Verify against a clean project with the same dependencies using Node 24. Use only the supplied internal test fixtures with the checkpoint reader. The production importer reads JSON and replays legal decisions.

The following commands assume the extracted files are available alongside the candidate source. Choose a fresh output directory to avoid reusing cached results. The baseline files use the original public revision. The separate expanded study headers are retagged only inside compat.mjs.

```sh
npm run check
npm test
npm run build
npm run test:browser
node scripts/review17/picker.mjs
node scripts/review17/check-report.mjs MUTTS-Build-Review-17.html
node scripts/review17/eligibility.mjs
node scripts/review17/compat.mjs baseline
node scripts/review17/compat.mjs results/earned 0 1 study
mkdir -p repeat/earned repeat/paced
cp results/earned/* repeat/earned/
node scripts/review165/audit.mjs repeat/audit.json
node scripts/review17/routes.mjs baseline repeat/old 16
node scripts/review17/routes.mjs repeat/earned repeat/new 16
node scripts/review17/opening.mjs baseline repeat/pressure-old.json
node scripts/review17/opening.mjs repeat/earned repeat/pressure-new.json
node scripts/review17/pace.mjs baseline repeat old
node scripts/review17/pace.mjs repeat/earned repeat new
node scripts/review17/pace.mjs repeat/earned repeat followup
python3 scripts/review17/analysis.py repeat reference
python3 scripts/review17/outcomes.py repeat baseline
python3 scripts/review17/report.py repeat repeat.html
```

To reproduce the new progression path from scratch with the current candidate, run the following in a new folder instead of copying the expanded checkpoints. The candidate will write its current generator marker instead of the earlier private study header.

```sh
node scripts/review15-earn.mjs repeat/earned take
node scripts/review16-checkpoints.mjs repeat/earned take
```

The opening and pacing scripts instrument only their own Node process. Normal AI and guardian selection remain unchanged in the candidate. Route comparisons branch before a fight and reuse identical legs. The frozen inputs contain completed town states. Loading a player's old save in the game continues to use the old generator throughout.
