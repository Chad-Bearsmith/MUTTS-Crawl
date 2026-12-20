# Build Review 14 · High-BP Skills and defensive development

**Implementation approved for the next playtest.** The historical study used 0.8.7 at c0ab342. The [design guide](BUILD-DESIGN.md#check-what-each-tag-changes) records the targeting correction. See the [approved follow-up](#approved-follow-up) for the local changes. The original matched trials describe experimental purchases and the earlier playtest.

## Approved follow-up

The designer requested Innate at any time, with increasing availability by 150 BP. The [preference roll](../src/rules/innate.ts) uses the Skill's purchased BP and a separate deterministic draw. It starts at 5% for low BP, increases by one percentage point per BP above 95 and caps at 90%. The designer approved this curve after reviewing the local implementation and sampled offer rates. The purchase compiler decides legality. This changes no SRD prices.

| Skill BP | Preference | Player Upgrade | Independent Upgrade | Eligible Enemy guard |
|---|---:|---:|---:|---:|
| 100 | 10% | 23/200 | 23/200 | 54/500 |
| 125 | 35% | 70/200 | 70/200 | 175/500 |
| 150 | 60% | 120/200 | 120/200 | 300/500 |
| 175 | 85% | 171/200 | 171/200 | 423/500 |
| 200 | 90% | 181/200 | 181/200 | 500/500 |

Run `node scripts/review14-offers.mjs 200` against the current source. Iron Gate and Latch’s Lock the Gate used the same 200 seeded menus per price so their rates are directly comparable. All 2,000 menus had three distinct choices. The test confirmed the exact exchange cost and rejection of unconfirmed exchanges. A different kit can produce different rates. In 600 starting Builds, 42 had an Innate Defend.

- A legal Reaction can offer Innate on Improvement or Fusion. It can still fill a slot if the preference roll misses. An existing [N Free] requires explicit replacement. A paid [1 Free] exchange costs 25 more BP, and the preview flags a remaining Cooldown. Keep the BP and optional removal paths. A funded addition that cannot replace the older Tag skips the redundant combination.
- Personal guards, selected Skill and Independent rewards and the Tideglass Buckler can roll Innate at their original prices. Keep the support and resource costs of other plans. Mantle rewards can complement existing guards with Hidden, matching protection and support.
- Breakwater, Spindle, Harrier, Kiln and Molting can roll Innate even at Basic Foe. At 200 BP and higher those five plans use their established repeatable variants. The other five plans retain distinct responses. The Enemy column counts those five eligible plans only, 100 draws per plan. The construction audit covered 1,000 Enemies per tier across all 12 tiers.
- Remove the redundant targeting credits, preserve genuine counters and avoid selling Unopposable on Attacks or redundant numerical reach with Any. At 200 BP and up, Steady Hand supports a later attack above half wounds. Keep Hold Fast unchanged. There is no forced early End Turn or change to hidden power calculations.
- The local replay identifiers are `journey-v16` and `encounters-v10`. Prior local Journeys remain available for export and deletion. No new playtest has been published.

### Local checks

Across five prices, 1,500 Independent reward pairs offered distinct Skills even when the same guard could use two different timings. Innate appeared on 15, 53, 92, 137 and 145 of 269 defensive Skills at the respective prices above. Limited cleanses remain in that denominator. Among 3,000 market draws, the Tideglass Buckler carried Innate in 14/174, 46/146 and 87/139 cases at 100, 125 and 150 BP respectively.

A 100 BP Change Tack on Journey 50 started at Total 60. With the tested +4 BP Improvement, keeping all Tags gave 64 and buying Innate in place of [1 Free] gave 39. The Cooldown stayed in force. The test covers both choices and replays the confirmed exchange. Spending 25 extra BP this early is a meaningful loss. The player can decline it.

The automated route on seed 8 replayed 4,755 commands across 42 attempts. It won 35 combats and cleared 15 dungeons. This single route reached the 175 band and did not test Heroic Boss balance. Treat it as a replay check. The 9,510 trials below predate the new availability curve.

Type checking and the production build passed. All 284 rules and regression tests and 57 browser tests passed. The packaged game also passed the guardian route on desktop and phone and a separate phone check of the Innate exchange preview. After approval, the packaged game passed offline startup, mid-combat replay, dungeon travel, post-clear Training, and phone export and import.

## Historical study

## Recommendation

Keep normal Initiative, AP, the hidden five-purchase calculation and the approved encounter thresholds. Withdraw the early End Turn idea from [Review 13](BUILD-REVIEW-13.md). Make a credible repeatable defense an ordinary option as BP grows. Give different plans different ways to survive, with enough BP left for the roll. Let players choose which protections to trade away. Keep three legal Upgrade options when available.

First address redundant credits and purchases, then test the choices during earned progression. Review Kiln and Molting separately before using them as mandatory guardians. The experiments found meaningful ways to survive the opening but did not establish general encounter balance.

## Pay for a real restriction

On an ordinary [Reactive] [Self Only] Defend the owner cannot be the source and must be a target. [If Targeted] never changed eligibility across 24 combinations of source and target list. Remove the redundant 10 BP credit. Keep the condition where an ally being attacked would otherwise enable a [Source Only] counter. [Dynamic] and [Target Self] can also widen the response window. All three exceptions were checked with the [engine](../src/rules/events.ts).

- Of 600 current starting Builds across all 19 plans and ten sampled situational opponent and tier combinations, none had this redundant credit. The historical Falling Reed example did.
- In a stratified sample of 100 Enemies at each of 12 tiers there were 920 affected Skills. Stand Ground accounted for 220, Seal the Breach for 500 and Last Reserve for 200. The offline variants had zero. These counts describe purchases in a sample with equal plan frequencies.
- The corrected baseline changed 33 of 990 detailed fight records. All 792 fights outside Tollkeeper and Gambit reproduced exactly. Overall player wins remained 324. The replay replaces the old experimental numbers. The released generator remains unchanged.

### Stone Guard and Ash Mantle

Stone Guard at 200 BP buys [Reaction] [On Attack] [Defend] [Innate] [Reactive] [Self Only]. The Tags cost 70, leaving **130**. Ash Mantle at 200 BP buys [Passive] [Boost Defend] [Fortune Defend] [Hidden] [Reduce Fire]. Its Tags cost 75, leaving Magnitude 25. The supported guard rolls at **155 with Advantage** while the Boons apply. In a separate engine check an ordinary incoming 180 Degrees opposed by 105 dealt 50 Cold or 25 Fire. This example costs two purchases. It was checked separately from the earned Builds.

## Fixed-budget comparisons

Start with 11 earned Journeys, each developed with Health, mixed and Stamina priorities. At the 200 band, five of those Journeys had an improvable owner Defend of at least 175 BP under each priority. Match those 15 checkpoints to three opponents from each of ten Heroic Boss plans. This yields 450 rested duels per condition. The player went second in 291. Acting means a normal command other than End Turn on the slower side's first turn. Reactions alone do not qualify.

| Condition | Player acted second / 291 | Player won second / 291 | Boss won second / 159 | Player wins / 450 |
|---|---:|---:|---:|---:|
| Corrected baseline | 6 | 6 | 12 | 153 |
| Player exchanges [1 Free] for [Innate] and clears Cooldown | 10 | 7 | 11 | 155 |
| Also reinvest optional protection Tags in the Defend Total | 77 | 45 | 2 | 202 |
| Also buy [Hidden] on a Passive | 127 | 79 | 2 | 236 |
| Both sides make the simple Innate conversion | 10 | 3 | 146 | 16 |
| Both convert, player focuses the Defend | 77 | 8 | 139 | 28 |
| Also buy player [Hidden] | 129 | 17 | 143 | 33 |
| Also focus the main Attack | 129 | 27 | 106 | 80 |
| Also spend 50 BP on [Undefendable] | 129 | 61 | 27 | 193 |
| Focused Attack without bypass, varied Boss defenses | 128 | 63 | 61 | 161 |
| Also delay Steady Hand until over 50% Wounded | 182 | 87 | 65 | 181 |
| Also adapt one player purchase to each Build | 179 | 83 | 61 | 181 |

In the baseline, none of 198 second direct hits were defended. The simple exchange covered all 176 second hits reached, but first-hit Defeats rose from 86 to 107. A focused guard cut that to 44. Adding [Hidden] brought it to 28, with 289 first hits reaching resolution. Conditioning on reaching a second hit changes the sample.

The Town Crier's 235 BP Hold the Square went from 75 to 40 with the exchange and Cooldown removal. Reinvesting optional protections brought it to 165. The focused trials remove [Unopposable], [Unreactable], [Unerring] and [Unreducable] where present on the guard. Losing real protections is a tradeoff. The Passive pays 40 BP for [Hidden], losing 8 Magnitude on its other Boons. These are fixed-BP alternatives. A single Upgrade cannot usually produce them.

The focused Attack retains Damage choices, a defining Bane and shorter reach. The varied Boss test gives Breakwater, Spindle, Harrier, Kiln and Molting Innate. Harrier moves, Kiln's guard works below half wounds and Molting's requires a wound. Kiln and Molting also resist their own element. Other plans use tools such as limited guards, movement, removal and counters. The plan is independent of the player's inventory. In the construction sample, 50 of 90 Defends per tier at a Skill limit of 175 or more were Innate, up from zero. This is a test distribution.

The final row tried a piercing Spar Thrust, Slashing Support for Thread Mender, an unwounded opening on Hear Ye, Psychic Support for Twin Chime and a bypass on Briar Knight’s personal counter. The counter retains [If Targeted]. One new opponent per plan gave 59/150 player wins versus 51/150 before individual changes. The original 450 fights tied overall. Preserve different ways to answer a guard instead of requiring universal bypass.

## Opening AP and transfer to other opponents

Starting from later Steady Hand, add [If Wounded] only to Hold Fast on Kiln, Molting and Marksman. Recompile at the original BP. Initiative order stays fixed. Opening AP can change.

| Opponent draws | Median AP when Boss led | Player acted second | Player won second | All player wins |
|---|---:|---:|---:|---:|
| Original three plans | 14 | 19/107 | 3/107 | 12/135 |
| With wound condition | 6 | 70/107 | 22/107 | 30/135 |
| New draws | 13 | 12/42 | 5/42 | 8/45 |
| New with wound condition | 6 | 30/42 | 2/42 | 5/45 |

Marksman accounts for 13 of the original 18 extra wins. Kiln shifted from 0 to 1 player win in 45 and Molting from 1 to 5. Extra turns replicated on the new draws. Extra wins did not. These are the same players and few new opponents.

Across all 990 fights per condition, player wins and player actions going second were 324 and 20/660 at baseline, 59 and 61/660 with simple bilateral Innate, 323 and 48/660 with early defensive Support or cover, and 456 and 649/660 if the leading Boss also voluntarily passed before attacking again. The last condition is a historical control only.

Earlier, 19 Health checkpoints faced ten Heroic Elites each. Baseline, varied defenses and later Steady Hand gave 43, 36 and 37 player wins out of 190. Players acted second in 11, 32 and 51 of 130. The Elite comparison focuses eligible guards and removes ineffective Attack purchases without blanket Hidden. Seeds 2 and 86 already owned charged Dispersers differing only by Damage. Keep all in combat and verify each against the remaining kit individually. Check equipment repetition separately.

## What the player can actually choose

Eight menu probes per eligible Skill and path gave 240 current offers. All had three Tags. Innate appeared in 42/120 high-BP menus, with Cooldown still present in 19 of the 42, and in 0/120 lower-BP menus. None required the [1 Free] exchange. The [primary offer path](../src/rules/growth.ts) skips Innate on a free Reaction. The fallback can still offer it.

In separate proposals, offer a clear [1 Free] exchange and show the Total before and after. On the staged path the player drops one or two optional protections first. Clear Cooldown separately when present. Use one change per Improvement. Verify the three distinct choices and the option to keep the BP. These checks use simulated marks and insert the proposed exchange. They do not measure the frequency or time required to earn it.

| Median Total across 120 high-BP probes | Original | Quick exchange | Staged exchange |
|---|---:|---:|---:|
| Same starting BP | 75 | 48 | 98 |
| Including Improvement gains | 75 | 51 | 103 |
| Marks required | 0 | 1–2 | 2–4 |

In nine of the 33 Boss checkpoints, an Attack paid for [Unopposable] or a numeric distance already covered by [Any]. [Oppose] already excludes Attacks. A diagnostic removed the unused Tags and the corresponding BP, holding printed Totals fixed. Seven checkpoints dropped from the 200 band to 175, including one with a Reaction Attack. Preserve earned BP. Prevent misleading upgrades and let players reallocate points.

## Reproduce with Node 24

To reproduce the historical comparisons, use the Review 12–14 scripts with the source at c0ab342. The current generator already applies the approved changes. Use the [Review 13](BUILD-REVIEW-13.md#reproduce-with-node-24) output directory as `prior`. Its parties, live and earlier folders supply the input. Start a fresh output directory for a new revision. The simulation scripts resume complete files within the same revision.

```sh
out=$(mktemp -d)
node scripts/review14-audit.mjs "$prior" "$out"
node scripts/review14.mjs "$prior" "$out"
node scripts/review14-builds.mjs "$prior" "$out" 0 1 varied,late,pressure,bypass,eliteBase,general,generalLate
node scripts/review14-plans.mjs "$prior" "$out"
node scripts/review14-stamina.mjs "$prior" "$out"
node scripts/review14-summary.mjs "$prior" "$out"
```

The summary checks 9,510 records for coverage and pairing. Repeated draws and growth paths are related observations. The automated policy, rested duels and selected earned checkpoints limit generalization. These figures do not establish a human win rate or the cost of consecutive dungeon battles.
