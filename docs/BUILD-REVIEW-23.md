# Earned progression and strategic diversity · 0.8.13

**Keep the 64 starting archetypes for now.** The strongest gap appears when several enemies share a Zone. Across the full starting roster and a second, longer progression sample, the player never got a legal combat choice with [N Targets], [Multitarget N] or [Explosive N]. Some enemies already use these Tags. Giving players a thematic way to earn them would add a new decision to existing Builds.

## What changed in the playtest

New Journeys use the [approved Build variations](BUILD-REVIEW-22.md) and [optional group rules](BUILD-REVIEW-20.md). The [target controls](BUILD-REVIEW-21.md) use the same options as the combat engine. The roster previews everyone at the site without revealing Enemy Skills or Flaws. One victory advances the streak once and gives one payout. A new Skill uses the highest actual member’s tier. Required guardians, specialists and Bosses remain solo. Existing journey-v17 saves keep their original generator and solo placements.

No new archetypes, Tag sources, reward weights or difficulty changes were introduced in this pass. Observations below come from offline drivers using actual Journey commands. The game collects no telemetry.

## What characters did

The breadth sample covers one seeded draw of each starting plan. Each character attempted 12 dungeons and also fought on the overworld. The driver completed 572 of 768 dungeon visits and won 810 of 1,056 battles. It deliberately took visible optional groups when it could reach them. Only 44 battles involved groups, 41 of those against two Basic Foes. It won 38 of the 44.

The table counts battles with at least one legal choice or use of the indicated kind. A Skill can contribute to several rows. A Remove Tag can be part of a guard even when nothing gets removed.

| Player choice | Available in battles | Used in battles | Starting plans using it |
| --- | ---: | ---: | ---: |
| Action with Attack | 1,030 | 1,025 | 64 |
| Defend | 846 | 827 | 63 |
| Recover | 883 | 507 | 60 |
| Bolster | 716 | 545 | 44 |
| Ordinary Move command | 1,030 | 129 | 35 |
| Support | 122 | 96 | 13 |
| Independent using a Skill | 153 | 127 | 12 |
| Attack as a Reaction | 85 | 77 | 9 |
| Delay or Delayed effect | 98 | 91 | 9 |
| Use a named resource | 102 | 51 | 6 |
| Multiple targets or area | 0 | 0 | 0 |

**Different choices can hide behind similar totals.** On seed 10 the Grave Gardener used Acid to build Nectar for Recovery. On seed 23 the Amber Host used a failed Piercing attack to become Hidden. On seed 121 the Glassblower could become Hidden after removing a Bane. Their common Attack, Defend and Recover labels conceal different reasons to spend AP or take a Reaction.

**The missing choice has a specific cause.** The three targeting Tags are absent from the starting, shop and new Skill recipes. The live addition filter in [progression.ts](../src/rules/progression.ts) also excludes them from the [growth offers](../src/rules/growth.ts) used for upgrades and funded rewards. The staged combat tests show that the engine and controls can handle all three. In the breadth sample, Enemy rolls with one of these Tags appeared in 275 battles, predominantly self-destructive Explosive attacks. A Tag on a roll does not imply multiple recipients were hit.

**Some infrequent choices were available.** The driver spent named resources in half the battles where it had a legal opportunity. It usually chose to focus fire, spending ordinary movement AP to close gaps. The driver has explicit priorities for certain named Skills, and cannot estimate how humans value moving, waiting or setting up. It chose an Attack on 6,392 of 7,426 player Action Skill uses. This excludes Reactions and ordinary commands.

## Longer progression sample

A separate panel of 20 seeds covering 16 starting plans continued until the first rested 175 BP band or 32 dungeon attempts. It completed 420 of 572 visits. It won 728 of 911 battles, including 73 of 99 group fights. Of those 99 groups, 96 were in dungeons and three on the overworld. The two samples overlap and should not be added together.

| Group encountered | Longer sample |
| --- | ---: |
| Two Basic Foes | 36 |
| Three Basic Foes | 14 |
| Four Basic Foes | 24 |
| Two Basic Elites | 22 |
| Basic Elite and Basic Foe | 2 |
| Heroic Foe and Basic Foe | 1 |

Groups were optional and these samples favored early tiers. The results do not establish balance for higher tiers, or whether the extra time is worthwhile for players. The route visits an overworld battle only every fourth attempt. Its encounter mix is therefore a poor estimate of natural play.

## Recommended next experiment

Compare earned upgrades to an existing Attack on the same saved approaches. Try a second chosen recipient on a precise shot, a picked subset in one Zone for a sweeping weapon, and a whole-Zone blast with friendly-fire risk. Keep the single-target option available. Check Skill Total after Tag costs, AP, effective damage, accidental ally hits and the next mandatory guardian. Include solo fights to measure the tradeoff. Review the choices before changing the live pool.

## Checks and reproduction

The production sampler matched the independently reviewed placement code on 442,368 site checks and 36,864 dungeon draws across all 12 packages. This checks thresholds, seeds and policy agreement, independently of the combat results.

The two saved routes in tests/fixtures are ordinary command histories from the longer panel. Seed 36 exercises defeat and Consequence. Seed 23 exercises a partial Flee, mid-fight resume, four-Enemy victory and one payout. Browser checks import both, inspect names, switch targets and filter by Zone. Separate tests use the original Review 21 demonstration Skills with the live panel, including affirmative confirmation for friendly fire and one payout for two defeats in one action. The demonstration Skills stay outside the release bundle.

Run with Node 24 in the project root. Use separate empty output directories for the two panels.

```sh
node scripts/review23/placement.mjs
node scripts/review23/progression.mjs .artifacts/coverage 0 1 12 plans
node scripts/review23/report.mjs .artifacts/coverage
node scripts/review23/progression.mjs .artifacts/longer 0 1 32
node scripts/review23/report.mjs .artifacts/longer
npm run check
npm test
npm run build
npm run test:browser
npm run test:playable
```

For each tactic the report prints three lists covering battles, group battles and Journeys. Within each list the counts represent availability to the player, player use and identified Enemy Skill rolls. The enemy column excludes ordinary movement and commands. Enemy identification uses the source’s catalog and journal title. The automated runs used no human players or physical phones.
