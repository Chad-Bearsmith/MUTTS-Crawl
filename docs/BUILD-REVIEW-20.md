# Build Review 20 · Mixed Enemy groups and dungeon difficulty

**Offline review complete.** Keep the approved 12.5 BP steps. Offer groups as visible, optional encounters. The clearest risk was losing the optional fight before reaching the next guardian. Adding recovery opportunities would do little to address that problem.

**Designer approved** the mixed formations, frequencies, Downtime and single payout below for the next group playtest. Review 21 covers presentation before integration. MUTTS Crawl 0.8.12 still generates solo encounters. Mandatory guardians, specialists, AI, rewards, saves, BP calculation and the live playtest are unchanged.

## Approved encounter rules

Keep the original solo budget draw, including existing chances of getting easier fights. Protect mandatory guardians and specialists. At an eligible ordinary site, a group can replace the whole solo draw. Never add a partner to an existing Boss. Reserve every actual Boss fight for solo play. Character power stays hidden.

| Tier | Two Foes | Three Foes | Elite + Foe | Four Foes or two Elites | Foe + previous tier Foe |
|---|---:|---:|---:|---:|---:|
| Basic | 125 | 137.5 | 137.5 | 150 | — |
| Heroic | 175 | 187.5 | 187.5 | 200 | 175 |
| Legendary | 225 | 237.5 | 237.5 | 250 | 225 |
| Mythic | 275 | 287.5 | 287.5 | 300 | 275 |

The values are minimum BP Power Values. The three-Foe and Elite + Foe options use the same rolled budget as two Foes of that tier, with the extra 12.5 BP checked against the unrounded average. For example, a 137.5 BP character drawing a 100 BP slot still faces a solo Basic Foe. A 125 BP draw can instead offer a Basic group.

- **Overworld.** Roll 20% per eligible replacement. Keep surviving encounters unchanged.
- **Dungeon.** Roll once per generated dungeon with an eligible optional site. On one roll in three, select one such site by a seeded draw across all floors. Never place more than one group. No group below 125 BP.
- **Formation.** At the Elite budget start with two Foes. Once the midpoint is reached use 40% two Foes, 40% three Foes and 20% Elite + Foe. Above Basic, replace the second member in one quarter of selected two-Foe groups with a Foe from the preceding tier. At the next 25 BP budget, split groups evenly between four Foes and two Elites of the lower tier. These weights are starting values for playtesting.
- **Composition.** Draw distinct standard plans. Allow natural synergy. Keep all 64 standard Enemy archetypes available. Do not select opponents based on the character's weaknesses, individual Skills or prior losses.
- **Rewards.** Count one victory, advance the streak once and pay 10, 15 or 20 Wealth according to that streak. Roll the existing reward table once. Use the highest actual member's BP limit for a new Skill. Three Basic Foes yield a 100 BP Skill if rolled, a Basic Elite and Foe yield 125 BP. Keep expedition banking, the 5% Skill chance including 0.5% Independent, 20% Tag chance and separate 1% Flaw relief roll where applicable. Fleeing or losing after defeating part of a group earns nothing.

Four separate 5% rolls would raise the chance of at least one Skill to 18.55%. A single roll keeps the current reward pace per victory. The tradeoff is that an optional group can take longer and pay less BP than a solo encounter occupying its slot. Human playtesting should check whether players find the detour worthwhile. There is no claim here about optimal rewards per minute.

## Three Foes versus an Elite and a Foe

These are **player victories**. Parentheses show losses before the first normal action. The player may still have reacted. A normal action is a choice other than End Turn during the player's own turn.

| First earned crossing | Fights per formation | Solo Elite | Two Foes | Three Foes | Elite + Foe |
|---|---:|---:|---:|---:|---:|
| 137.5 Basic | 64 | 46 (6) | 55 (0) | 31 (1) | 28 (6) |
| 187.5 Heroic | 64 | 27 (10) | 33 (5) | 25 (10) | 19 (13) |
| 237.5 Legendary | 10 | 3 (3) | — | 2 (2) | 2 (3) |
| 287.5 Mythic | 4 | 2 (1) | — | 2 (1) | 2 (1) |

At 137.5, changing the same draw from three Foes to an Elite and Foe turned 11 victories into losses and eight losses into victories. At 187.5 it cost eight victories and gained two. The mixed pair warrants a smaller share of group encounters. Moving the approved midpoint is unnecessary on this evidence.

Build variation matters more than the overall win rate suggests. At 187.5, four characters lost all eight draws against three Heroic Foes. Two won all eight. At 287.5, the Millwright lost both draws in all three formations and the Seal Cutter won both in all three. The interactive report can filter each checkpoint by character and seed. Each character faced a different subset of opponents.

### Bosses and neighboring tiers

| BP | Draws per formation | Solo Boss | Elite + Foe | Two Elites | Boss + Foe |
|---|---:|---:|---:|---:|---:|
| 150 | 64 | 29 (9) | 49 (3) | 33 (4) | 19 (9) |
| 200 | 64 | 10 (35) | 27 (9) | 19 (14) | 9 (35) |

At 200, 35 of 64 solo Boss fights were already lost before a normal action. Adding a partner at entry offers little room for counterplay. This finding leaves the prior mandatory guardian decision intact.

For standard plans the Boss and next tier's Foe produce the same Build at equal seed. We checked that equality, then waited for the next tier's two-Foe threshold to compare a cheaper partner against a peer. The proposed formation uses two Foes.

| BP | Lead Foe | Previous tier partner | Same tier partner |
|---|---|---:|---:|
| 175 | Heroic | 20/32 | 16/32 |
| 225 | Legendary | 3/16 | 2/16 |
| 275 | Mythic | 3/6 | 2/6 |

The cheaper partner looks useful for variety. At 225 even this alternative produced seven losses before acting. Both upper tiers need more earned characters and opponent draws before broad conclusions.

## Enemy synergy

A Basic Elite Marksman can apply Amplify across all five Zones. Copper Swarm can benefit from matching damage and can Hinder Defend. We paired generated Piercing and Electric variants with identical Universal BP, Flaws and other purchases. Both variants appeared equally often on either side of the comparison. The matched and mismatched fights kept the same character, Marksman, combat seed and Initiative order.

| At 137.5 unless specified | Player wins out of 64 | Lost before acting |
|---|---:|---:|
| Marksman alone | 23 | 20 |
| Marksman and another standard Foe | 11 | 20 |
| Marksman and Copper Swarm, different type | 9 | 20 |
| Marksman and Copper Swarm, same type | 10 | 20 |
| Same matched pair against the 150 BP character | 35 | 8 |

In the matching sample, temporary Amplify appeared in 57 fights. It increased the partner's direct damage in six, adding 102 Damage Value after capping each hit at the remaining threshold. Hinder Defend reduced a declared Defend against the Marksman in four fights. The second attacker mattered more than the shared damage type in this test. This covers one interaction and gives no basis for banning plans or forcing combinations.

## Dungeon routes and recovery

Each row uses the same 64 route selections, 32 per tier and 32 per dungeon across Flooded Belfry and Sunken Kiln. We chose generated layouts with a first-floor ordinary Elite and either one or the maximum number of guardians for that band. The optional fight was replaced or skipped while preserving each route's guardian seeds, budgets and specialist assignments. A clear means winning all selected fights.

| Optional detour | Won detour | Faced a guardian wounded | Cleared route |
|---|---:|---:|---:|
| Skip | — | 3 | 43 |
| Original solo Elite | 30 | 3 | 22 |
| Two Foes | 45 | 4 | 38 |
| Three Foes | 33 | 3 | 26 |
| Elite + Foe | 19 | 0 | 18 |
| Same pair, save first recovery for later | 19 | 12 | 18 |

The mixed pair stopped 45 of 64 attempts immediately. Of the 19 victories, 18 went on to clear. Only two of the 384 branches used all three Downtime Scenes. These combat sequences assume a drained floor. They carry damage, marks and uses through combat settlement, omit navigation and optional prizes, and allow one scene between fights if wounded. They do not represent the probability of finishing an arbitrary dungeon.

**Keep three Downtime Scenes.** A second test selected 63 victories that left the player wounded. For each draw the first qualifying win was taken in order of three Foes, two Foes, then Elite. We rotated to a different Elite and Foe draw for the same character. The fresh reference won 30/63, carrying wounds won 27/63, one recovery scene won 29/63, and up to three won 29/63. Eight players were still wounded after one scene and six after allowing three. Fifteen used all three. Recovery used a legal repeatable Recovery Skill where available or Rest. The small net difference cannot settle the value of extra recovery on longer routes.

## Why roll once per dungeon?

Across 256 layouts per checkpoint, independent 20% rolls at every eligible site produced several groups on 66 maps at 200 BP. Rolling once preserved a mix of solo and group visits without making longer dungeons disproportionately crowded.

| BP | Maps with a group at 20% per site | Maps with several | Maps with the proposed single roll |
|---|---:|---:|---:|
| 137.5 | 33 | 5 | 43 |
| 150 | 105 | 29 | 76 |
| 187.5 | 139 | 55 | 81 |
| 200 | 148 | 66 | 83 |

Placement tests reused 256 seeds at 13 power values, covering 3,328 dungeon layouts and the same number of four-site overworld replacement samples. All 4,720 required guardian slots were preserved. Fixed character contexts determined specialist eligibility. The tests compare 10%, 20% and 30% replacement rates and check that reversing site order gives the same capped result. These are placement counts, not estimates of how often players choose to fight.

## Verification and limits

- Eight starting seeds across six character archetypes ran 160 attempts each under the existing solo progression rules. Training favored Defend, then Attack and Passives. Shared Improvement favored Stamina. The audit checked 70 first rested crossings and the length of 158,982 saved commands. All 16 party states shared with Review 19 at 150 and 200 matched exactly.
- The hidden average uses up to five eligible purchases. A five-purchase mean can cross 137.5 at 137.6. A four-purchase mean can hit 137.5 exactly. Threshold tests checked both cases at every midpoint. A real completion can overshoot.
- Five characters reached 237.5 and two reached 287.5. None reached 300. A separate 48-fight stress test gave eight copies of earned 200 BP parties hypothetical Training funds. At the Mythic midpoint they won 9/16 against the Elite, 8/16 against three Foes and 7/16 against the pair. These trials are excluded from the earned tables and do not establish affordability.
- The 2,285 resolved combat trials comprise 1,542 formation and synergy trials including the stress test, 600 route fights after reusing identical states, and 143 additional recovery fights. In each full standard formation sample all 64 plans occur once per occupied slot. Matched draws preserve the character, first construction seed, combat seed and player's Initiative die. Later rolls may diverge. Repeated characters and automated choices limit generalization to human play.
- Sampled replays matched full final combat state for 61 fights and 7,429 commands. Type checking, 292 game tests and 12 focused checks passed. The standalone report passed 76 control states at each of two viewport widths, 360 and 1,100 pixels. Reproduction instructions are in `scripts/review20/README.md`.

**Next review.** Before integration, preview how the player recognizes a group, chooses a target and reads results for several enemies. Expand earned high-tier testing, especially around 225–237.5 BP. No new playtest has been published.
