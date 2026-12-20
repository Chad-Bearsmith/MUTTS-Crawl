# Build Review 11 · Encounter difficulty

**Approved for 0.8.7.** The Journey uses [Review 07 specialists](BUILD-REVIEW-07.md), [Review 08 standard Enemies](BUILD-REVIEW-08.md), [Review 09 starters](BUILD-REVIEW-09.md) and [Review 10 growth](BUILD-REVIEW-10.md). Only solo encounters enter the game. Group comparisons remain headless.

## What a player experiences

- A starting character faces one Basic Foe at a time. Every Dungeon has at least one required combat, including relic and bell objectives. A visible stationary guardian stands next to the protected stair or objective. The Journal and confirmation prompt identify its job.
- A victory opens that part of the route. Keys and the bell’s wheel still matter. Players can leave early or Flee. Clearing the Dungeon and returning safely is the only way to reach Training and Improvement. All three Downtime Scenes remain available.
- Opponents persist across inspection, Reward choices, equipment changes, saves and floor visits. The initial map contains Basic Foes. A clear refills only defeated overworld sites, using the party at completion. Each new Expedition samples its entire opposition at entry. Existing survivors never promote by elapsed clears or by the number of available entrances.
- The internal score stays out of player-facing screens, combat logs and exported Journey data. Rewards read the actual defeated package. Characters do not receive a Boss reward for defeating a weaker guardian.

## Approved settings

Take the mean of the highest five invested BP amounts. Combined Health and Stamina form one candidate. Count Passives, the owner's Independent body and permanent equipment. Exclude Flaws, [N Uses] equipment, an Independent’s own purchases and inherited copies. [N Charges] qualifies. If fewer than five candidates survive Fusion, average those that remain. Compare without rounding. The minimum solo package is Basic Foe.

Use the R01 per-Skill budget as the threshold. Each 25 BP step from 100 through 300 admits the next package. Boss and following Foe share a budget. At those boundaries regular encounters can use either, while a final guardian at that budget uses the Boss. Generated Enemy Skills and Flaws remain private.

| Internal power | Required combats | Tested group options added at this point |
|---|---|---|
| 100–124 | 1 | None |
| 125–139 | 1–2 | 2 Basic Foes |
| 140–149 | 1–2 | 3 Basic Foes, or 1 Basic Elite and 1 Basic Foe |
| 150–174 | 1–2 | 4 Basic Foes, or 2 Basic Elites |
| 175+ | 1–3 | No extrapolation to untested groups |

The count is drawn uniformly through the lower of floor count and combat cap. Use the last floors first, with one guardian per selected floor. The selector gives ordinary sites a 40% chance at the current band, 40% at one lower and 20% at two lower. A final guardian has two chances in three at the ceiling and one at the preceding band. Clamp all draws at Basic Foe. In a two-fight Dungeon, the stair guardian uses the preceding band. In a three-fight Dungeon the stair budgets are 75 and 50 BP below the ceiling. At 175 the party faces a Basic Foe, then a Basic Elite, then either a Basic Boss or Heroic Elite.

## Validation and remaining decisions

Under the initial rule that always used the ceiling, some characters struggled to earn Improvements after promotion. The current draw retains the threshold while allowing a lower-budget guardian. Seed 2 visit 13 also exposed a cycle in Second Skin. A Health or Universal Boost could switch off the very Passive that enabled it by changing its wound percentage. The review compiler now rejects the circular combination when checking a purchase. The original path completed and replayed all 18 attempts after that fix.

All 24 seeds from 0 through 23 completed 18 attempts and replayed their command histories. They cleared 317 of 432 Dungeons. With one compulsory fight the result was 280/364. With two the result was 37/68. Basic Elite final fights went 61/128. Only 1/11 Basic Boss final fights succeeded. The samples include different parties and budgets, so the results do not isolate the effect of one extra fight.

A second run extended seeds 2, 3, 8, 9, 12, 13, 16, 17, 20, 21, 22 and 23 to 42 attempts each. These overlap the first cohort. The final version cleared 279/504. Among the final fights, Basic Boss went 34/123 and Heroic Elite went 13/37. None of the seven Heroic Boss fights succeeded. The first eight extended seeds initially cleared 0/6 three-fight routes. After reducing the early stair budgets, the final sample cleared 1/6. This sample is too small to certify late-game balance.

The player controller makes legal choices using visible information. It trains up to three affordable Skills, prioritizes Passives and accepts generated Rewards. It varies gear purchases, tries Fusion on a subset and takes some range Upgrades. These are reproducible examples of play. Real players may be better at using acquired options. Trials include no special counter-picking and no catch-up bonus.

The group comparison used 100 matched draws per scenario with the same opponent seeds and two progression paths. One concentrates BP in the primary Attack, one Passive and the Universal pool. The other first adds three funded Tag Rewards. All 2,600 isolated combats resolved. At 150 the player won 76% and 51% against four Foes, and 65% and 42% against two Elites. Keep groups in the study until their presentation, reward distribution and release are approved.

## Release checks

The balance tables above describe the original standard-opponent pilot. The combined release also draws situational opponents, so some individual fights and subsequent choices change. Select each specialist from the party and environment at generation. Changing gear or draining Mist leaves the existing Enemy intact. The Steam Crab check uses seed 1, Build 1 in the Belfry.

Two release checks use different routes. The basic test controller fights an optional opponent on entry and then attempts the objective. It cleared 23 of 144 visits across 12 characters. These figures include the extra fight and the controller's simple action priorities. They are a reason to test the cost of detours with players.

The release replay for seed 8 completed 42 attempts with 19 clears, 38 victories and 4,720 commands. This is one regression case. Continue testing high-tier balance with other characters. The release uses `journey-v15` and the existing device Bestiary. Older versions and the isolated pilot files are incompatible. Manage Saves still allows exporting earlier local Journeys.

Run from the project root using Node 24.

```sh
npm run dev
npm run test:review11
npm run build
npm run test:review11:browser
node scripts/review11-play.mjs 0 24 18
node scripts/review11-groups.mjs 100
```

For each extended seed, pass the seed, 1 and 42 to the Journey script. Set REVIEW_SAVES to an existing directory to export the first reachable examples of each Basic guardian. Set REVIEW_THREE to a positive number for separate three-guardian trials from an earned town state at 175 or higher. The save fixtures in the review package use seed 8 and cosmetic names Rowan I, II and III for easy identification.

The implementation lives in [scaling](../src/encounters/scaling.ts), [world sites](../src/world/region.ts), [Dungeon generation](../src/dungeon/explore.ts) and [the offline group selector](../scripts/review11-formations.ts). See [the checks](../tests/scaling.test.ts).

### Three-guardian stress check

From the town states earned by seeds 12, 16, 20 and 22 after 42 attempts, play 20 additional three-guardian branches each. Select branches by floor and guardian count only, alternating the Belfry and Kiln. Resume each next visit from the original party by leaving the previous entrance without keeping the trial’s outcomes. This isolates the challenge at a fixed Build.

| Seed | Internal BP | Cleared |
|---|---:|---:|
| 12 | 193.6 | 8/20 |
| 16 | 200.4 | 1/20 |
| 20 | 193 | 12/20 |
| 22 | 175 | 5/20 |

The combined result was 26/80. At 200.4 a single party accounted for all the trials at the Heroic Boss ceiling. Keep the threshold under review and sample other developed Builds there before making any broad balance changes. Three required combats remain a provisional setting.
