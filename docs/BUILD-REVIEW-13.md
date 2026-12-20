# Build Review 13 · Initiative, opening turns and survivability

> **Historical results.** [Build Review 14](BUILD-REVIEW-14.md) supersedes the experimental Defend prices and withdraws the early End Turn recommendation. Review 13 originally credited [If Targeted] on [Reactive] [Self Only] guards. The review scripts now omit that redundant restriction. Use Review 14 for the corrected comparisons.

**Offline study of 0.8.7 at c0ab342.** In 990 Heroic Boss fights the Initiative winner won 954 times. The slower side declared a Reaction in 981 fights but took a normal action on its own opening turn in only 43. Players who lost Initiative took a normal action in 20 of 660 fights.

## Original recommendation, withdrawn

Keep the SRD rules, R01 budgets, player choices and approved encounter thresholds. Consider one Heroic Boss behavior for a limited human playtest. Reinvest Steady Hand in early defense. If the Boss moves first and would make a second Attack Action on that turn, have it end the turn instead. Allow all ordinary Reactions and later turns. This is a choice by the Boss using existing commands. There is no new cap on Attacks or AP.

With that combination, players who lost Initiative acted in 649/660 fights and won 152/660. All 33 combinations of starting character and growth priority gained chances to act. Overall player wins rose in 30 and tied in three. The remaining risk is a predictable Boss that passes up a winning move. When players moved first they still won 303/330. Check both orders with human players before considering adoption. Keep the trial out of the release and leave other tiers alone.

## What the first turn costs

Under [SRD 35](https://github.com/Chad-Bearsmith/MUTTS-Companion/tree/20940721ed334145e467c201f1e524a335205665/packages/data/releases) see Initiative, Deployment, Action Points, Defend and [N Free]. The [combat engine](../src/rules/combat.ts) starts these duels at zero AP. Deployment grants no AP. Stamina affects Initiative and the [turn grant](../src/rules/rounds.ts). Free uses refresh at the start of the user's turn. Defend reduces the incoming result and can still leave enough Damage for Defeat.

| Direct Attack on player in Boss opening | Resolved | Defended | Took Damage | Defeated on that hit |
|---|---:|---:|---:|---:|
| First | 659 | 659 | 611 | 179 |
| Second | 469 | 0 | 469 | 248 |
| Third | 207 | 0 | 207 | 159 |

One of 660 Boss openings had no resolved direct Attack on the player. Of the 469 second Attacks, the self-Defend check found 309 blocked by Cooldown and 160 with free uses spent and no AP for a paid use. The table follows direct Attacks on the owner, excluding other targets. Each row counts only fights that reached that hit.

For example, the Health-focused Gale Sailor in Journey 8 faced 14 opening AP. The first Ember Scale produced 146, gained 175 from Support and lost 71 to Change Tack. That left 95 of the player's 345 Defeat Threshold. The second Attack produced 154 with no Defend. The Boss still had 12 AP.

## Matched trials

Each row uses the same 990 matchups. The last two columns cover only the 660 where the Boss moved first. A normal action includes movement or another command on the slower side's own opening turn. Passing, a prompt alone and Reactions do not count.

| Condition | Player wins | Slower side acted | Slower side won | Player acted going second | Player won going second |
|---|---:|---:|---:|---:|---:|
| Released | 324 | 43 | 36 | 20 | 15 |
| Later combatant deploys as far away as legal | 356 | 88 | 62 | 65 | 44 |
| Reprice both owners' free Defends as Innate | 48 | 390 | 318 | 81 | 18 |
| Defensive Steady Hand alone | 323 | 76 | 47 | 48 | 20 |
| Both sides end before repeating an Attack Action | 166 | 793 | 170 | 466 | 3 |
| Only the Initiative winner ends early | 125 | 793 | 387 | 466 | 91 |
| Defensive Steady Hand plus early end only when Boss leads | 455 | 677 | 179 | 649 | 152 |

Early endings apply only to the first normal turn. Every other choice follows the same policies. The [alternate purchases](../scripts/review13-guards.mjs) use the original BP. Innate changes Skill Totals and removes selected restrictions. The defensive version replaces offensive Support with Support for a Defend, or an early free Defend for a Boss lacking opening cover. This alone reduced first direct hit Defeats across both sides from 182 to 11, but repeated Attacks still closed most fights. Only 27/330 Bosses won going second with either defensive version. This study did not isolate a Boss-only early end without the Skill change.

| Universal priority | Player moved first | Released wins | Candidate wins | Acted after Boss led, released → candidate | Won after Boss led, released → candidate |
|---|---:|---:|---:|---:|---:|
| Health | 37/330 | 38 | 89 | 12 → 293 of 293 | 8 → 60 of 293 |
| Mixed | 118/330 | 118 | 165 | 8 → 209 of 212 | 7 → 55 of 212 |
| Stamina | 175/330 | 168 | 201 | 0 → 147 of 155 | 0 → 37 of 155 |

## Scope and checks

The eleven qualifying [Review 12](BUILD-REVIEW-12.md) starts cover ten player plans. Reuse the Health and Stamina histories. Earn mixed Journeys by improving the lower purchased Universal when offered a shared mark, favoring Health on ties. All reached the 200 band. Differences in equipment, Flaws, victories and growth can accumulate. For each rested checkpoint use three draws per standard Enemy plan across ten plans. Hold the initial draw, Initiative order and opening AP constant across alternatives. Different choices can change subsequent rolls.

In separate released controls the slower side acted in 177/190 fresh Basic Foe fights and 39/190 Health-focused Heroic Elite fights. It won 92 and 19 respectively. These samples use different parties and tiers. Treat the 7,310 automated trials as repeated observations. They do not estimate human win rates or Dungeon clears. The two-fight stair budget remains a separate review.

## Reproduce with Node 24

First generate the Review 12 earned, duel and Stamina data. Set `prior` to that study's output directory. Use fresh local scratch space for this study. Only read trusted local checkpoints.

```sh
out=$(mktemp -d)
node scripts/review13-earn.mjs "$prior" "$out"
node scripts/review13.mjs "$out" live,wide,single,lead
node scripts/review13-guards.mjs "$out" 0 1 innate,shield,reserve
node scripts/review13-control.mjs "$out"
node scripts/review13-summary.mjs "$out" "$prior"
```

The summary validates all seven schedules, compares 660 released fights with Review 12, verifies the example exchange and checks that the two defensive alternatives agree exactly when the player goes first.
