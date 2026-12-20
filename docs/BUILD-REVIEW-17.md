# Build Review 17 · Mandatory guardians with 64 archetypes

**Designer decision for 0.8.12** • Preserve policy A, including guardian budgets, Boss frequency and opening tactics. The approved 64/64 roster, Multiremoval and save fixes proceed separately. The rest of this report records the offline tests and the original recommendation, which was declined.

**Original recommendation** • Keep all 64 starting archetypes and all 64 standard Enemy archetypes eligible. At the 200 BP band, use the lighter stair, one-third Boss draw and paced opener together. This is the PL row in the evidence. The local candidate includes the approved roster expansion, save handling and Multiremoval fix. The guardian changes remain an offline experiment. Live 0.8.11 is unchanged.

## What the player would experience

- Every dungeon still has at least one mandatory fight. On a route with exactly two required fights, the first guardian draws a 150 BP package instead of 175. This gives a Basic Boss or Heroic Foe. One- and three-fight stair assignments stay as they are.
- The final draw at this band is one-third Heroic Boss and two-thirds Heroic Elite. A newly eligible Boss is still possible immediately. The draw uses the encounter seed. It never inspects player defenses, previous losses or the name of the Enemy plan.
- If the final guardian wins Initiative, its AI prefers other choices after one Attack Action on its first turn. It can still move, recover, bolster, counterattack or Defend. Reactions remain legal. The preference ends after that turn. If the player leads, the guardian uses its usual tactics throughout.
- Leave all other bands, optional fights, mandatory counts, AP, costs, Skills, Flaws, rewards by tier and player choices alone. The different tier mix does change how often players see each tier's rewards. Long-run progression under that mix still needs playtesting.

## Matched dungeon results

The baseline uses the approved 64-plan Enemy pool and the existing guardian rules. Each comparison holds the earned character and route seed fixed. A clear requires winning the required fights, taking the exit and reaching Training. Acting means taking an ordinary action other than End Turn in the final fight. Deployment and Reactions do not count.

| Earned characters | Routes | Reached final | Acted in final | Cleared | Clear rate |
|---|---:|---:|---:|---:|---:|
| New pool · baseline | 480 | 414 | 265 | 127 | 26.5% |
| New pool · proposed | 480 | 458 | 452 | 209 | 43.5% |
| Earlier pool · baseline | 512 | 445 | 300 | 161 | 31.4% |
| Earlier pool · proposed | 512 | 497 | 488 | 240 | 46.9% |

For the newly earned characters, 84 losses turned into clears and two clears turned into losses. Fourteen of 15 characters improved overall and one tied. The earlier group had 82 gains and three losses across routes. Fifteen of 16 characters improved and one tied. No party lost clears in aggregate under the proposal.

Both locations improved. Newly earned characters cleared 69 → 106 of 240 Flooded Belfry routes and 58 → 103 of 240 Sunken Kiln routes. Across the first eight visits to each entrance, clears rose from 66 to 111. Across the next eight, they rose from 61 to 98.

**Bosses remain dangerous.** New parties won 28 of 147 Heroic Boss finals reached and 181 of 311 Heroic Elite finals reached. When the guardian led, they won 34 of 187 final fights. When the player led, they won 175 of 271. A chance to act does not guarantee a win.

## Why these three changes

| Policy | Two-fight stair | Boss chance | Opener | New parties acted / cleared | Earlier parties acted / cleared |
|---|---:|---:|---|---:|---:|
| A | 175 | ⅔ | Usual | 265 / 127 | 300 / 161 |
| S | 150 | ⅔ | Usual | 289 / 134 | 327 / 172 |
| F | 175 | ½ | Usual | 286 / 159 | 329 / 188 |
| SF | 150 | ½ | Usual | 316 / 169 | 362 / 202 |
| L | 175 | ⅓ | Usual | 312 / 182 | 361 / 214 |
| SL | 150 | ⅓ | Usual | 344 / 192 | 399 / 229 |
| P | 150 | ⅔ | Paced | 450 / 163 | 487 / 189 |
| PF | 150 | ½ | Paced | 451 / 190 | 488 / 215 |
| **PL** | **150** | **⅓** | **Paced** | **452 / 209** | **488 / 240** |

**Stairs.** On the 271 two-fight routes, reaching the same final guardian improved from 148 to 244. This alone produced only 18 additional clears. Stairs were a real obstacle and explained a minority of the losses.

**Final tier.** For 543 routes reaching a Boss under baseline stairs, we also tested a Heroic Elite with the same plan, encounter seed and arriving party. Player wins rose from 96 to 308. Keeping half Bosses with the paced opener yielded 19 fewer new-party clears and 25 fewer earlier-party clears than one-third. The one-third draw still produced 313 Boss assignments among 992 routes.

**First turn.** With the lighter stair and one-third draw fixed, the paced opener raised ordinary actions from 743 to 940 among the same 955 reached finals. Clears rose from 421 to 449. This is primarily a change in how often the player gets to participate.

### Separate test of defense and follow-ups

For each earned party we took the first two single-fight Boss routes at each entrance. All 124 baseline results agreed with the route trials. We changed only the AI choices in each diagnostic.

| Diagnostic | Player acted | Player won |
|---|---:|---:|
| Usual behavior | 59 | 17 |
| Decline Defend Reactions | 59 | 55 |
| Decline all other Reactions | 69 | 32 |
| End before the second opening Attack Action | 122 | 31 |

Declining Defend disproportionately changed wins without giving more players a turn. The last diagnostic was deliberately broader than the final proposal. It ended the Boss turn early even if the player went first. The narrower PL policy preserves every Reaction and allows other Actions.

## Where the result is still weak

The weakest two newly earned parties each cleared only one of the initial 32 proposed routes. We kept their exact earned purchases and ran the next 16 visits at each entrance for those two and two stronger examples of the same archetypes.

| Archetype and seed | First Defend Total | Stamina BP | First 32 | Next 32 |
|---|---:|---:|---:|---:|
| Millwright 8 | 75 | 70 | 1 | 2 |
| Millwright 36 | 127 | 110 | 26 | 20 |
| Riddle Teller 16 | 78 | 85 | 1 | 8 |
| Riddle Teller 26 | 115 | 99 | 21 | 18 |

All four had Innate on the first Defend. They differed in other purchases, Universal BP, locations and rolls. Lower Defend Totals and Stamina deserve a closer look. These comparisons cannot isolate a cause. Keep the plans eligible and inspect the progression choices that produced those gaps before changing their recipe or the power calculation. These 128 later visits are separate from the 992-route comparison.

## Coverage and interpretation

- The 20 starting seeds are the Review 15 progression panel. Earlier characters earned their purchases under the prior generator. The new group earned everything with the expanded player and Enemy pools. The policy accepted Innate on the primary Defend if the exchange left at least 60 Total, with eligible Cooldown removal as a fallback. No BP or recovery was granted by the harness.
- Sixteen earlier parties and 15 newly earned parties reached the first town checkpoint in the 200 band within 72 attempts. The rest contribute to the progression and save checks only. The new group represents 13 distinct starting archetypes at that band. All 64 are eligible. There is no claim of equally deep progression testing for each.
- Each checkpoint supplies 16 visits at each entrance. The 992 routes have 792 distinct final encounter seeds across groups. Repeated visits, branches and reused seeds are correlated. These results measure one automated policy and do not estimate human win rates. Branches share identical prefixes. Training and later rewards do not accumulate across the route trials.
- The 512 earlier-party baselines reproduced Review 16.5 draw, archetype, tier, count, arrival and outcome exactly. The older parties face the expanded pool only for this experiment. Existing saves keep their original generator.
- All 64 plans appeared in reached finals in each group. A separate 2,048-layout check of the proposed draw yielded all 64 as Bosses and all 64 as Elites across 692 Boss and 1,356 Elite assignments. No special cases for Kiln or Molting. Across 2,048 starting drafts there were 1,728 distinct trios. Construction checks covered 6,144 starting choices and 1,024 Enemy seeds at each of 12 tiers, with 64 plans observed at every tier.

## Multiremoval and replay

Flexible Remove effects with Multiremoval now present one selection list across the actual recipients. Select any subset, all or none. Closing the picker spends nothing. Named Remove X matches stay automatic. A Skill with targets left open until release uses the conditions then present. A locked declaration keeps its original choices. The Enemy selects helpful removals from legal recipients.

The game validates the decision and ordered condition indexes against the current choices. It no longer builds all subsets in advance. Regression tests cover 128 conditions on one target, an 80-condition explosion, deferred release with 64 conditions, duplicate and invalid indexes, automatic names, excluded conditions, and Enemy selection. The desktop and touch fixture tested closing, selecting, clearing, confirming and skipping.

Continue and Manage Saves retain the journey-v17 storage namespace. The bellwater-5 marker keeps a Journey on the original 19 starter and ten standard Enemy recipes for its lifetime. New Journeys use crawl-64-v1. Both reconstruct from recorded decisions. Standalone encounter exports use encounters-v12 and accept encounters-v11. Unsupported versions and generators remain rejected.

Twenty synthetic 0.8.11 exports with 114,946 recorded commands reconstructed their frozen states and exported byte-for-byte. We also verified 20 expanded study histories with 127,094 commands against their frozen states. Only the private study headers were retagged in the test harness. The game rejects those private files. Tests also cover mid-combat resume, pending results, standing in a dungeon, continuing into another encounter and returning to town.

## Verification

Type checking and the production build passed. The build retained Vite’s chunk-size advisory. All 292 automated tests and 70 browser tests passed, plus the separate Multiremoval picker and report checks. Touch checks used Chromium emulation.

The evidence archive includes the frozen synthetic inputs, route rows, diagnostics, scripts, report and test summaries. Use the included README for reproduction. The test-only guardian policies live under scripts/review17 and cannot affect normal play.
