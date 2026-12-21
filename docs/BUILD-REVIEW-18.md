# Build Review 18 · Earned progression and encounter scaling

**Decision for review** — Keep the current five-investment average and the existing guardian rules. For the next balance study, carry forward both Training priorities. The player stays free to build either way.

**Release status** — [0.8.12](https://chad-bearsmith.github.io/MUTTS-Crawl/) ships the approved 64 starter and 64 standard Enemy archetypes for new Journeys, the Multiremoval fixes and save continuity. Existing Journeys keep their original generator. The proposed guardian changes were declined. This study runs offline against [f00e4c0](https://github.com/Chad-Bearsmith/MUTTS-Crawl/commit/f00e4c030a5c452362c2e1e33ad8e9e765fb4a50). It changes no game rules.

## What the same BP can buy

Two Millwrights arrived at the 200 band with identical Defeat Thresholds and Innate Defend. The first had invested **more BP** in its primary Attack. After Tag costs and starting effects, its Attack Total was 58 points lower. It also had a weaker Defend and went first in only four encounters.

| Starting plan and seed | Power | Defeat Threshold | Attack BP | Attack Total | Defend Total | Initiative Total | Went first | Boss wins |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Millwright 8 | 200.0 | 219 | 217 | 100 | 72 | 78 | 4/64 | 0/64 |
| Millwright 36 | 200.8 | 219 | 208 | 158 | 142 | 161 | 49/64 | 26/64 |
| Riddle Teller 16 | 200.8 | 222 | 180 | 104 | 85 | 108 | 24/64 | 3/64 |
| Riddle Teller 26 | 202.8 | 243 | 210 | 130 | 124 | 132 | 31/64 | 14/64 |

The gap within a plan matters. Removing either archetype from the generator would throw away strong runs along with the weak ones. The BP score works as a progression gate. It says little about how those points convert to actions and results inside one band.

## Are earned characters getting stronger?

Yes. The same 15 characters faced the same 12 Enemy designs and encounter seeds at each eligible checkpoint. Each cell is wins out of 180. Reading down a column holds the opponent tier fixed. Reading across a row shows the cost of moving up a tier.

| First rested checkpoint | Basic Boss | Heroic Elite | Heroic Boss |
|---|---:|---:|---:|
| 150 | 50 (27.8%) | — | — |
| 175 | 115 (63.9%) | 41 (22.8%) | — |
| 200 | 159 (88.3%) | 93 (51.7%) | 21 (11.7%) |

The 12 Boss draws here are part of the full 64. Across all 64, the original 15 won **160/960 (16.7%)**. The five Journeys that missed 200 still contribute to the earlier bands. Including all 20, wins at 150 were 63/240 against Basic Bosses. At 175 they were 156/240 against Basic Bosses and 57/240 against Heroic Elites.

## What changes when the player prioritizes Universal Training?

Health and Stamina share a Training fee. They also share one Improvement choice. The original policy sometimes paid that fee by selecting Health, then chose Stamina. The repeat moved that single purchase to the top of the Training list. Both policies chose Stamina when the shared Improvement was available.

Eight selected Journeys were re-earned from creation with this one policy change. The comparison uses the same starting seeds, card choices, budgets, rules, encounter draws and combat strategy. Earlier choices affect later rewards, Flaws, rolls and dungeon visits. This measures the whole route taken under that policy. It cannot isolate the effect of a single point of Stamina.

| First checkpoint and test | Defend first | Universal first |
|---|---:|---:|
| 150 vs Basic Boss | 24/96 | 38/96 |
| 175 vs Heroic Elite | 24/96 | 31/96 |
| 200 vs Heroic Boss | 95/512 (18.6%) | 154/512 (30.1%) |
| Went first vs Heroic Boss | 217/512 | 331/512 |
| Reached a normal turn vs Heroic Boss | 298/512 | 357/512 |
| Won when acting first in Initiative order | 73/217 (33.6%) | 140/331 (42.3%) |
| Won when the Boss led | 22/295 (7.5%) | 14/181 (7.7%) |

Six characters gained wins and two tied. Of 512 matchups, 68 losses became wins and nine wins became losses. The first 12 draws improved from 14/96 to 25/96. The other 52 improved from 81/416 to 129/416. More frequent opening turns explain part of the gain. Both groups remained vulnerable when the Boss led.

| Character | Dungeon attempts to 200 | Paid shared Training | Initiative Total | Defend Total | Boss wins out of 64 |
|---|---:|---:|---:|---:|---:|
| Millwright 8 | 48 → 45 | 0 → 12 | 78 → 115 | 72 → 81 | 0 → 21 |
| Millwright 36 | 58 → 59 | 6 → 23 | 161 → 190 | 142 → 137 | 26 → 28 |
| Riddle Teller 16 | 40 → 40 | 1 → 13 | 108 → 134 | 85 → 74 | 3 → 3 |
| Riddle Teller 26 | 51 → 49 | 2 → 26 | 132 → 177 | 124 → 105 | 14 → 22 |
| Bell Jumper 75 | 55 → 52 | 3 → 17 | 109 → 129 | 98 → 92 | 3 → 8 |
| Coin Diver 17 | 61 → 47 | 6 → 19 | 123 → 134 | 119 → 112 | 3 → 3 |
| Moon Fencer 22 | 50 → 51 | 3 → 28 | 119 → 167 | 120 → 107 | 7 → 21 |
| Seal Cutter 34 | 48 → 53 | 0 → 17 | 129 → 172 | 148 → 126 | 39 → 48 |

Arrows run from Defend first to Universal first. All eight reached 200 again. In seven cases, Defend Total fell. The two tied cases had higher Initiative and weaker Defend. That tradeoff is worth retaining in the tests. A single automated strategy could make the same encounters look substantially easier or harder.

## Does Defend actually save fights?

Yes. At the first 200 checkpoint, 14 of 15 original characters had an Innate primary Defend. The other character had no qualifying Defend Reaction. We replayed the original 960 Boss fights, verifying each original win, round count and first normal turn. At the first chosen personal Defend Reaction we also followed a branch choosing Pass for that and each subsequent personal Defend choice. All other decisions used the same automated policy. A separate control removed personal Flaws from copies before combat.

| 15 characters × 64 Bosses | Passed on Defend | As earned | Personal Flaws removed |
|---|---:|---:|---:|
| Reached a normal turn | 420 | 544 | 562 |
| Reached a normal turn when Boss led | 30/570 | 154/570 | 172/570 |
| Wins when Boss led | 7/570 | 40/570 | 46/570 |
| Wins when character led | 92/390 | 120/390 | 142/390 |
| Total wins | 99/960 | 160/960 | 188/960 |

- The owner chose Defend in 809 fights. All 6,834 uses were free. Passing cost 61 victories and gained none. This test cannot establish the value of paying AP for Defend or the isolated value of the Innate Tag.
- Seal Cutter 34 fell from 39 wins to 19 when passing. Millwright 8 used Defend in all 64 fights and still lost all 64. Availability and effectiveness are separate questions.
- Clearing personal Flaws gained 31 wins and lost three. It left Initiative order unchanged. Independent Flaws, prior losses and missed purchases stayed in place. Different decisions can consume dice differently. This is a short-term diagnostic, with no change to removal prices or opportunities.

## Should the power formula change?

The live score averages the five largest eligible BP investments before Tag costs. Combined Health and Stamina compete for one position. Owner Passives, permanent equipment and Independent bodies are eligible. Flaws, limited-use equipment and an Independent's own Skills are excluded. The unrounded score determines the highest eligible band in 25 BP steps. This value stays hidden during play.

| Formula on the 55 original checkpoints | Lower band | Same band | Higher band |
|---|---:|---:|---:|
| Top five, current rule | 0 | 55 | 0 |
| Top three | 0 | 49 | 6 |
| Best four plus mandatory Health and Stamina pool | 32 | 23 | 0 |
| Mean of all eligible investments | 55 | 0 | 0 |

- Top three would already promote Glass Diver 20 and Moon Fencer 22 to the 225 band. Both won only seven of 64 Heroic Boss fights at 200.
- Guaranteed inclusion of the Universal pool lowered 13 of 15 original 200 checkpoints, including the strongest character. With the live calculation, that pool reached the fifth investment or tied it in zero of 15 originals and five of eight Universal-first repeats. Forcing its inclusion would change progression for many strong characters as well.
- The all-Skill average put both Millwrights and Seal Cutter 34 in the 125 band. On separate copies we granted a legal 100 BP Skill to each of the 55 original checkpoints. All 55 averages fell and five crossed another band downward. All three short-list formulas stayed stable in this reward test.

These are estimates of eligibility on fixed characters. We did not replay entire worlds under hypothetical formulas. The test supports keeping the live rule while measuring how different investments perform.

Within the 15 original 200 checkpoints, the rank correlation with wins was 0.84 for opening Attack Total, 0.68 for Defend Total among the 14 characters with a Defend, 0.57 for Initiative Total and 0.13 for top-five BP. The BP scores ranged only from 200.0 to 203.6 by construction. These are descriptive associations in a small selected group. Replacing invested BP with a character's highest printed Total would also ignore conditions, support, range, costs and synergy.

## Scope and next test

- Twenty starting seeds carried over from Review 17. All reached the 150 and 175 bands and 15 reached 200 within 72 dungeon attempts. Those 15 cover 13 starting archetypes. The eight repeated starts include the two same-plan pairs and selected stronger and weaker runs. They are a subset of the 15.
- Across 28 histories, 1,467 dungeon attempts yielded 79 first-entry checkpoints in the three bands. The combat study covers 3,032 earned one-on-one fights, 960 Flaw controls and 809 distinct Pass branches. The 151 fights without a personal Defend selection have identical Pass results. Verification replays are excluded from the count.
- The automated player selected the starting card by seed modulo three, accepted rewards and bought up to three affordable eligible Training marks after a clear. Its original priority was Defend, Attack, Passive, then other purchases. When offered, it took Innate on the primary Defend if the resulting Total stayed at least 60, or could remove Cooldown. Other Upgrades retained BP. Shop and Fusion decisions followed the same routine. All progression used real Journey commands.
- Tests start rested and use normal combat rules, Initiative and AP. Attack and Defend Totals describe the first matching Action and Reaction with starting condition modifiers. They cannot capture every in-combat modifier. A normal turn means reaching a Your Turn prompt. The observed count here also equaled the number taking a non-End action at 200 on the original Boss panel.
- These are correlated simulations under an automated policy. They do not establish human win rates, specialist difficulty, a full dungeon clear rate or equal coverage of player archetypes. One standard Boss draw per Enemy plan gives breadth and limited variation within each plan.

**Next is Build Review 19, multiple Enemies against a solo baseline.** Review 11 tested 2,600 isolated fights under earlier recipes. Its 150 BP win rates varied from 51% to 76% against four Basic Foes and 42% to 65% against two Basic Elites. Recheck the candidate group sizes at their original thresholds with the expanded roster, both progression strategies, matched solo encounters and explicit counts of turns lost before an action. Review 20 can address mixed tiers, Enemy synergy and dungeon attrition. Groups remain offline.
