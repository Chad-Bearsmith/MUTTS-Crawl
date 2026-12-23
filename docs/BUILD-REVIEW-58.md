# Build Review 58 · SRD 42 integration

**Approved for playtest 0.8.35.** The Deployment Round precedes Round 1. Crawl omits Surprise rounds. No changes to encounter budgets, Enemy recipes, rewards, art, or audio.

## Rules and decisions

Crawl uses the [published SRD 42](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/ecfc87e05f64f44f6dfcc27342eaddc13c8e6b0e/packages/data/releases/srd.json) from Chad Bearsmith. The Companion calculation in `packages/core/src/domain/play.ts` still used ×3 at that revision. The published Damage & Defeat and Enemy Rules both specify ×5. I followed the published rules in Crawl and left Companion untouched.

- **Defeat Threshold** equals five times current effective Health. This includes starting values, changes in combat, Independent bodies and their purchase and progression previews. An effective Health of 40 means defeat at 200 Damage Value. At 140, both [Over 70% Wounded] and [Under 70% Wounded] are satisfied. The updated Skill and Flaw descriptions refer to the actual threshold.
- **[Automatic] and [Move]** may occur together. The game resolves all eligible targets, selections, movement and Critical choices. AP costs, range, once-per-event limits, movement prevention and legal responses to a Reaction still apply. Manual defenses keep their choices.
- **GM discretion in Crawl** means using as much movement as the final result and battlefield permit. If both directions give the same distance, move toward the recipient’s home side, Zone I for allies and V for Enemies. Anchored and Stationary bodies stay put. Immobile absorbs movement normally. On a Critical Success the game doubles positive Degrees and takes Advantage at zero. On a Critical Failure with an AP choice it spends the acting unit’s own AP first.
- **[If Success] and [If Failure]** check the results relevant to the Reaction’s Trigger Tags. If Fire fails and Blind succeeds, [On Fire] [If Success] stays closed. [On Bane] [If Success] and [On Fire] [If Failure] can open. A mixed [On Attack] can satisfy either gate. Each selected recipient must qualify for the relevant effect. [Source Only] retains the initiator ruling. Initial gates still use the initial roll. Zero final Degrees can succeed. Named removal and delayed targeting retain the original trigger through a save.
- **Saves** use `journey-v20` for the new thresholds and per-effect results. A v19 direct save cannot be opened in this build. Existing local v19 records are left in storage. Existing pre-42 test histories that depended on the old combat length were replaced with current direct test fixtures for the two group encounters. This does not add a player save conversion.

## Combat length

The main comparison holds the build and matchup fixed. It uses fighters with **two defenses available at zero AP**. Deployment is separate and the first playable round counts as Round 1. A Round 1 defeat may occur after the player acted.

| Sample | Paired fights | Earlier ×3 mean | ×5 alone mean | SRD 42 mean | Median before → now | Round 1 defeats before → now |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Overworld | 2,430 | 1.621 | 2.277 | 2.281 | 1 → 2 | 10 → 2 |
| Final Guardians | 810 | 1.659 | 2.577 | 2.556 | 1 → 2 | 4 → 0 |
| Overworld at 200+ BP | 1,323 | 1.397 | 1.872 | 1.872 | 1 → 1 | 5 → 0 |
| Final Guardians at 200+ BP | 441 | 1.537 | 2.413 | 2.356 | 1 → 1 | 0 → 0 |

The 200+ rows are subsets. Across the full BP range, 90% of fights in each category ended by Round 4. At 200 BP and above, 55.18% of overworld fights and 65.99% of final Guardian fights ended in Round 1. Every one of those first-round endings was a player victory. At 100 BP, the new averages were 6.19 and 5.17 rounds respectively.

The multiplier accounts for most of the pacing change. Comparing the earlier ×5-only study with this release, 33 overworld encounters and 17 final Guardians changed round count or outcome. The longest standard matched Guardian fight lasted 83 rounds, with Veil Fisher at 250 BP on seed 4037702024. The two remaining Round 1 defeats were Wake Sentinel at 125 BP on seed 257528975 and Lantern Eel at 187.5 BP on seed 782950448.

## Automatic movement

All 24 starting archetypes with a Move defense could obtain [Automatic] through real Improvement offers. The 10 BP Restriction credit raises the Skill Total by 10 in addition to the Improvement gain. Adding Move to the Automatic version also passed the eligibility check.

The separate movement experiment keeps the guard’s BP fixed and adds [Automatic] to that guard. It therefore includes both the automatic decision and the normal Tag credit. It makes no changes to generated starting builds.

| Movement sample | Pairs | Median rounds, manual → automatic | 90th percentile, manual → automatic | Median player decisions, manual → automatic |
| --- | ---: | ---: | ---: | ---: |
| Overworld | 864 | 2 → 2 | 4 → 4 | 25.5 → 17 |
| Final Guardians | 288 | 1 → 1 | 4 → 5 | 26 → 14 |

Player decisions count commands the simulation selected from a nonautomatic menu, including Pass. One decision may involve several taps. Result confirmations are outside the simulation.

**Canyon Guide, 200 BP, seed 1255315492.** At Ferry Crossing against a Heroic Boss, manual Swing Clear ended in a win on Round 22. With [Automatic], the same deployment in Zone I produced a win on Round 566. I replayed the fight beyond the 500-round study limit. The repeat reached the end of Round 500 with the same count of 29,604 commands. The extended result counts once, at full length.

The guard repeatedly moved the player out of attack range. The player spent AP returning to range while the Boss used Catch Steel, Reset Stance and Mortar to recover. Both sides kept taking turns. Changing only the player's deployment to Zone II or III led to victory in Round 1, before Swing Clear fired. These alternate deployments are diagnostic and are excluded from the original comparison.

**How concentrated was this?** Seven of the twelve automatic trials against this same opponent seed lasted more than 50 rounds. At 300 BP, the same seed produced a Mythic Boss. The manual build lost in Round 2. The automatic build won in Round 908 on extended replay. At 275 BP the corresponding results were a loss in Round 2 and a win in Round 474. The other 36 Canyon Guide trials all ended within seven rounds.

Including all seeds, Automatic raised the overworld mean from 2.16 to 5.35 rounds and lowered the final Guardian mean from 3.13 to 2.71. Across the 1,140 pairs outside this seed, the combined mean shifted from 2.33 to 2.36 rounds. The median stayed at two rounds. The comparison includes all seeds in the main results.

**Recommendation.** Keep [Automatic] optional on movement defenses and retain the normal Flee option. This recurring matchup does not justify adjusting all Enemy defenses or adding a round limit.

## Method and checks

The earlier defended comparison supplies 3,328 matched trials, with 64 archetypes at 13 BP thresholds, three overworld seeds and one final Guardian per build and threshold. Verify player, power, scenario seed, tier, group, specialist status, battlefield and Environmental Zone before comparing results. The player follows a fixed decision policy. It does not choose to Flee.

Every build gets a Tideglass Buckler from real Market stock at the appropriate 25 BP step. The 100 BP builds keep their original personal Tags. At higher thresholds the personal guard, when present, uses [Innate] and the nonmoving guards also use [Automatic]. There are two defenses ready at zero AP for 54 of 64 builds at 100 BP and 63 of 64 at later thresholds. The remaining 88 trials appear in the match file but are excluded from the main averages. The simulated equipment and guard choices deliberately favor defense. These results do not measure typical Journey difficulty, the chance of finding the equipment, or whether players would take those Upgrades.

The separate 1,152 movement trials cover 24 archetypes at the 12 thresholds above 100 BP. Each gets the same three overworld and one Guardian matchup as before. The earlier earned Journey snapshots are outside this study.

**Verification.** All 4,480 simulations finished, including the two extended replays. The release build, TypeScript check and diff check passed. All 67 test files passed together with Node's isolated runner. The shared-process run initially picked up stale tests. I rechecked the affected cases after updating their fixtures and assertions. All 446 cases passed across runs. All 98 Chromium cases passed across runs, including keyboard and touch group targeting, Improvement previews, offline save recovery and reopening interrupted combat. Browser checks used desktop and emulated phone viewports. No physical phone was tested. Captures used a paused patrol clock in the group test and longer waits under load. The live game timer is unchanged.

### Reproduce

Run from the Crawl repository with Node 24 and Python 3. The paired CSV from this review or the original defended comparison can supply the archived ×3 and ×5 results. The new simulation uses only Crawl. It does not read Companion at runtime.

```sh
node scripts/review58/upgrades.mjs
node scripts/review58/pacing.mjs matched
node scripts/review58/pacing.mjs move
REVIEW_JOB=1252 ROUND_LIMIT=2500 node scripts/review58/pacing.mjs move
REVIEW_JOB=2404 ROUND_LIMIT=2500 node scripts/review58/pacing.mjs move
REVIEW_JOB=1252 DEPLOY_ZONE=2 node scripts/review58/pacing.mjs move
python3 scripts/review58/compare.py MUTTS-Review-58-Matches.csv
python3 scripts/review58/report.py
```

Outputs are under `.artifacts/review58/`. The CSV uses archived encounter numbers. The job ID is the order used by the current simulator. The script rejects unmatched trials and unresolved limits. In the match file, `x3` and `x5` are archived results, `srd42` uses all current rules and `auto_move` is the optional movement test. A blank movement result means that the trial is outside that sample. The summary reports the nearest-rank 90th percentile.

Rules and adaptations © Chad Bearsmith and contributors, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
