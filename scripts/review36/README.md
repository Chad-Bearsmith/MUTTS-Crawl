# Build Review 36 · Flaw generation and design

This is a standalone review of [MUTTS Crawl 0.8.23](https://github.com/Chad-Bearsmith/MUTTS-Crawl/tree/588ca6d0fa99519e9be65672e2986e75abbf9c2c). The proposed purchases exist only in these studies.

Read [the report](../../docs/BUILD-REVIEW-36.md) for the interpretation, sources, license and limitations. The archive already includes the measured results in `.artifacts/review36/`. To replay, use a clean checkout of that revision, extract the archive at its root and use Node 24.22 or later with the project's dependencies. Pandoc is needed only to build the offline HTML. Run the following from the project root in Bash. Replaying overwrites the included results.

```bash
mkdir -p .artifacts/review36
node scripts/review36/audit.mjs > .artifacts/review36/audit.json
node scripts/review36/pairs.mjs 0 1 > .artifacts/review36/pairs-0.jsonl
PAIR_OUTPUT=.artifacts/review36/paired.jsonl node scripts/review36/results.mjs .artifacts/review36/pairs-0.jsonl > .artifacts/review36/results.json
node scripts/review36/recipes.mjs > .artifacts/review36/recipes.json
node scripts/review36/pilot.mjs > .artifacts/review36/pilot.jsonl
node scripts/review36/pilot.mjs --revised > .artifacts/review36/revised.jsonl
node scripts/review36/pilot.mjs --gate > .artifacts/review36/gate.jsonl
node --test --test-isolation=none tests/{condition-effects,triggered-flaws,enemy,packages,starters,combat,spoils,fusion,rewards,combat-results}.test.ts > .artifacts/review36/rules.log
node scripts/review36/report.mjs
```

The last command writes `.artifacts/review36/MUTTS-Crawl-Review-36.html`. Open it locally to filter the 4,096 matchups. The HTML embeds its data and works offline. Printing it omits the interactive controls and includes the summary tables.

## Reading the results

- `audit.json` covers all standard packages, the situational samples, Independent funding, targeted Consequence draws and pairs of Consequences. Forced offers and draws measure content. They cannot establish the chances of receiving an offer during a Journey.
- `paired.jsonl` is ordered by player and Enemy archetype. Each line is a seeded pair. Reconstruct the player using `assembleStarter(draft(ps)[choice], ps)`, the Enemy using `generateEnemy(es)` and the duel using `duel(player, enemy, key, 0)` from Review 16.5. The stored draft index is zero based. The explorer displays it starting at 1.
- `won` and `baseline` count player wins with and without Enemy Flaws respectively. `rounds` and `baseRounds` use the same order. `initiative` records a first-actor change. `slow` flags Hinder Initiative. `changed` compares the selected summary fields defined in pairs.mjs. `match` is FP with a plausible printed counter, independent of actual play. `results.json` aggregates those comparisons.
- `recipes.json` records compiler, ownership, stacking and threshold probes. `pilot.jsonl`, `revised.jsonl` and `gate.jsonl` cover five first drafts, three revisions and the reversible Leech. They compare proposals to the released Enemy using the Review 12 policy. These trials use different opponents and a different policy from the larger matrix.
- For each pilot row, `heal` counts fights where the proposed Enemy declared a Recover Skill. `active`, `next` and `max` measure activation, follow-up and peak Magnitude. `swung` and `rounds` count pairs where the winner or duration changed. Baselines repeat across revisions. One common starting seed cannot guarantee identical later rolls if the action order changes.
- `rules.log` records 48 focused tests from the pinned release. Timings vary across machines.
