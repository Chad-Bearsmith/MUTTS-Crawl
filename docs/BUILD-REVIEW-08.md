# Build Review 08 · Standard Enemies

**Approved for the next playtest.** The [Skill & Build Design Guide](BUILD-DESIGN.md) governs the [standard generator](../src/rules/enemy.ts). All 12 Enemy packages use one construction path. This approval covers the recipes. Higher-tier balance will be reviewed separately.

## How to read a roll

A seed chooses the plan, then a matching signature, supporting purchases, a guard window where applicable, and weaknesses. Artwork, the player's choice and combat rolls do not select the standard opponent. These plan names belong to offline review. They never expose Enemy Skills or Flaws in the play interface.

A Basic Foe has 100 Universal BP, 300 general BP, a full 100 FP, and four 100 BP purchases. The dedicated Expertise allowance stays unused. Its primary Attack reaches distance 0 and 1 and needs no wound, charge or setup. The other purchases develop that plan. A second Attack shares the Damage type and requires a distinct window or job. Every guard has 1 Free and either a cooldown or a wound threshold. The opponent can press during the gap.

| Plan | Example seed | What changes the player's decision | Player wins in the matched sample |
|---|---:|---|---:|
| Breakwater | 7 | Close-range Amplify, strong guard and failed Stamina support. Force an approach, then attack outside the guard window. | 54/81 |
| Spindle | 8 | Recurring Damage and limited-frequency self-repair. Cleanse the thread or press through the repair cooldown. | 33/77 |
| Tollkeeper | 0 | Attacks out to two Zones but collects its counter only at 0–1. Stay at two or bait the counter. | 38/76 |
| Leech | 18 | A successful hit while wounded unlocks Feed. A timely Defend can also prevent the recovery. | 39/76 |
| Harrier | 14 | A close flash applies Blind. Preserve distance or clear it before committing the next attack. | 51/70 |
| Ambusher | 6 | Opening Hidden and Initiative end when wounded. Land an early hit before spending on a large payoff. | 49/79 |
| Kiln | 1 | A ranged shot becomes more dangerous after close-range Amplify. Step outside Boil Over's reach. | 38/75 |
| Marksman | 2 | Can mark from anywhere. Pressure the shooter or remove the vulnerability instead of retreating. | 40/83 |
| Molting | 30 | The hardened core adds defense and Fortune after a wound threshold. Apply Banes early. | 34/78 |
| Gambit | 4 | Trades a guard for a close counter once hurt. Save a ranged finish. | 29/73 |

## Construction beyond Basic Foe

The existing package table fixes the step. A Boss and the next power's Foe produce identical purchases from identical seeds. Each step raises the limit by 25 and adds two purchases. Recalculate the cost and magnitude of each purchase at its actual limit.

| Step | Packages | Limit | Purchases | FP | New intent |
|---|---|---:|---:|---:|---|
| 0 | Basic Foe | 100 | 4 | 100 | Core plan |
| 1 | Basic Elite | 125 | 6 | 250 | Extend the counter, heal, approach or Stamina response |
| 2 | Basic Boss / Heroic Foe | 150 | 8 | 450 | Strip a Boon after a hit or on an incoming attack |
| 3 | Heroic Elite | 175 | 10 | 700 | Trade early Support for later Reaction strength |
| 4 | Heroic Boss / Legendary Foe | 200 | 12 | 1,000 | Add close pressure or reinforce a two-Attack plan |
| 5 | Legendary Elite | 225 | 14 | 1,350 | Remove incoming Banes and support that response |
| 6 | Legendary Boss / Mythic Foe | 250 | 16 | 1,750 | Free interruption of recovery or support |
| 7 | Mythic Elite | 275 | 18 | 2,200 | Two emergency Recover uses while still on the field |
| 8 | Mythic Boss | 300 | 20 | 2,700 | Successful Stamina roll feeds protection |

Higher ranks spend growth FP on distinct typed vulnerabilities starting at Magnitude 5. Each successful incoming Damage event increases them. The balance buys a static weakness. Check the number and growth of these vulnerabilities, emergency recovery and reaction chains against progressed characters later. The extra pairs are a first design pass. No higher-tier balance conclusion is implied by structural or regression checks.

## Evidence

The earlier comparison used 768 different fresh builds from the Review 06 study against one ordinary Basic Foe each. The same player, foe seed, combat seed, deployment preference and Mist were reused. Changing decisions can change later rolls. The deliberate comparison had 425 player wins. The old standard generator had 718.

| Pass | Player wins / 768 | Primary rolls with at least 10 raw DoS | Longest fight |
|---|---:|---:|---:|
| First linked plans | 356 | 3,629/5,731 | 32 rounds |
| Remove excess credit from Boil Over, space out Feed, delay wound payoffs | 362 | 3,614/5,581 | 15 rounds |
| Open guard windows and limit retaliation | 432 | 3,265/5,020 | 28 rounds |

Final mean was 5.07 rounds. All finished. 28 foes fell before declaring an Attack. Primary DoS compares preview total with the die used, before critical choices and defense. The earlier standard result was 35.7%, compared with 65.0% here and 66.8% for the broader designed sample. No fixed win-rate target was used.

A separate matrix used 16 fresh draws of each of 13 Review 07 roles and each of the three ordinary draft choices. Each draw faced all ten plans, one Enemy per fight, with the same combat seed and alternating clear or Mist conditions. All 2,560 finished within 15 rounds. The 13 roles won 812/2,080 (39.0%). The ordinary choices won 51, 6 and 6 of 160 each, or 63/480 (13.1%). A second priority order won 60/480. The ordinary draft is a release risk. Review its unsupported actions and AP spending separately before pairing it with these Enemies live.

Player policy matters. Mirror Diver won 13/160 with the situational script and 28/160 with the special priority for Silver Cloth removed. This comparison does not estimate human win rates. Preserve genuine matchup differences. Review the value of a dispel against each target before spending an AP.

In seeds 0–9,999, 6,996 Basic Foes used a single Attack. The others split between the two distinct counter plans and the close payoff. Flaw counts of one, two and three occurred 4,261, 4,267 and 1,472 times. Ignoring names, order, raw Universal allocation and interchangeable Damage identities left 61 core purchase patterns and 673 including Flaws. These are purchase differences, not 673 distinct strategies. The generator has ten tactical plans.

## Reproduction

- Run `node --test --test-isolation=none tests/enemy.test.ts` for construction, growth and replay. A separate sweep checked seeds 0–255 for each of 12 packages at eleven wound levels, 3,072 Builds total.
- Run `node scripts/review08.mjs 16 0 both tactical` for the matrix. Each output line records role, plan, all seeds, environment, moves, Skill uses and the 1/10/25 raw DoS counts. Use `node scripts/review08.mjs 16 0 standard direct` for the second ordinary-draft policy. The historical 768 rows use the original offline Review 06 deck, separate from the matrix.
- Run `npm run dev` for the combined playtest with [Review 07 specialists](BUILD-REVIEW-07.md) and [Review 09 starters](BUILD-REVIEW-09.md). The historical starting-slot results above predate Review 09.
