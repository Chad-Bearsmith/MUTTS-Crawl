# Build Review 24 · Multiple-target Skills

**Historical 0.8.13 pilot.** [Build Review 25](BUILD-REVIEW-25.md) supersedes these recommendations for Tag Rewards and Upgrades. This follows the [earned progression audit](BUILD-REVIEW-23.md). The [review scripts](../scripts/review24) call the existing purchase compiler, party commands, movement, camp, combat engine and Enemy AI. They are outside the release.

## Proposed decision

- **[2 Targets]** is the first choice for an earned addition. Offer the funded version as an alternative to the usual Tag reward. The 10 BP grant preserves the Skill Total, range, Damage type, supported Boons and any Banes. The player chooses one or two eligible targets, even in different Zones. Targeting twice does not spend a second AP.
- **Improvement and Fusion** can optionally offer [2 Targets] in the third slot. It spends 10 BP from the Skill, so the preview must show the resulting Skill Total and the value for declining. Retain the first two choices and their exchanges. Never replace Innate, require a removal or stack targeting modes. The player can keep all the BP instead. I would prioritize funded offers for a first release.
- **[Multitarget 1]** costs 20 BP and selects a subset in one Zone. Try it on a separate four-Charge Skill or implement that uses the existing damage type. A close sweep reaches clusters at distances 0 and 1. It can spare an ally. This gives the second Attack a distinct purpose.
- **[Explosive 1]** costs 10 BP. Keep it on a separate ranged implement with four Charges, at distances 1–3. It affects every eligible occupant of the chosen Zone. Retain the friendly-fire confirmation. The player still has their original Attack for a mixed Zone. Three trial fights stalled when it replaced the main Attack.
- Keep starting kits and standard Enemy recipes as they are. Keep the Steam Crab and other specialists intact. No group-difficulty or guardian changes follow from this review.

For an Attack, the pilot considers permanent offers once groups are eligible. A character with an Independent can benefit from paired Recovery or Bolster earlier. The pilot uses a separate one-in-four draw within eligible opportunities, preserving the original type of drop, primary reward and recipient. This is a trial frequency. Adding a new alternative competes with the current alternate offer. Changing the offer list would require a versioned generator for new Journeys before release, since replays use indices.

## Matched results

Each column counts victories out of 40 starts. Through guardian requires both victories. The guardian itself was reached only after a group win. The later four-Foe, two-Elite and Boss columns come from a separate sample.

| Existing Attack | First group | Through guardian | Matched solo | Four Basic Foes | Two Basic Elites | Basic Boss |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Keep original | 31 | 25 | 20 | 24 | 20 | 13 |
| Upgrade · 2 Targets | 33 | 27 | 18 | 31 | 22 | 11 |
| Upgrade · Multitarget 1 | 24 | 20 | 11 | 22 | 14 | 9 |
| Upgrade · Explosive 1 | 27 | 22 | 20 | 25 | 17 | 11 |
| Funded · 2 Targets | **36** | **30** | **20** | **34** | **25** | **13** |
| Funded · Multitarget 1 | 31 | 25 | 20 | 30 | 22 | 13 |
| Funded · Explosive 1 | 30 | 24 | 22 | 28 | 22 | 15 |

**Why the pair works.** The funded pair reached multiple live enemies in 34 of the first 40 fights. The funded sweep did so in 11 and the blast in 10. Of 40 first groups, 35 had two Basic Foes, three had three, one had four and one had two Basic Elites. Clusters of three or more were more useful later. The funded sweep reached at least three recipients in 10 of 40 four-Foe fights.

**Effect per AP.** On the original Attack the player spent 282 AP across first groups, dealing 10,089 direct effective damage, or 35.8 per AP. The paid pair gave 43.8 per AP. The funded pair gave 57.8, with 12,133 damage for 210 AP. Count actual enemy Damage Value increases capped at the Defeat Threshold. Exclude later condition ticks and Draining costs. This measures only the tested Skill. Damage alone cannot predict victory.

**Paired changes matter.** Funded [2 Targets] converted six group losses into wins and one win into a loss. Five extra parties beat the next guardian. All 40 matched solo outcomes and all 40 later Boss outcomes stayed the same. Paid [2 Targets] gained four and lost two group wins. It gained one and lost three solo wins. A funded Tag raises invested BP and may advance later eligibility even when the current total stays fixed. No tested first-group grant crossed a full power band.

## Examples

- **Glass Diver, seed 20.** Shard Knife starts at 115 BP and Skill Total 60. The paid pair lowers it to 50, wins the group and the next guardian, then loses the separate solo control. The funded pair keeps 60 at 125 BP and wins all three. Its Remove Boon and Slashing Tags remain.
- **Millwright, seed 36.** On Jam the Gear, two AP delivered 84 effective damage originally, 172 with the paid pair and 212 with the funded pair. All three lost. This is a useful guard against treating extra damage as an automatic solution.
- **Reef Keeper, seed 171.** Crest is Anchored. When it shared the only enemy Zone in reach, the driver could no longer fire its blast safely or move Crest out. It reached the decision cap. The original shot and both separate implements got through the group and guardian. Seed 34 also reached the limit on two later blast replacements.
- **Reed Piper, seed 102.** Even a funded pair lost an original group win. The driver routinely spreads the shot when possible. Enemy Reactions, counterplay and subsequent rolls can change.

## Second pass with limited tools

The second pass supplied each tool separately at the lowest implement budget of 100 BP. Both retained the primary Attack and used its damage type. The policy spent a Charge only when it could include its intended target, reach at least two live enemies and avoid all allies. Each implement started with four Charges and the normal Transferable and No Improvement Tags. The market test retained the two other shelves, 100/125/150 BP bands and ordinary 200/450/700 Wealth prices.

| Kit | First group wins | Through guardian | Four-Foe wins | Four-Foe fights using tool |
| --- | ---: | ---: | ---: | ---: |
| Original | 31 | 25 | 24 | — |
| Reaping Arc · Multitarget 1 | 32 | 25 | 29 | 25 |
| Burst Vessel · Explosive 1 | 32 | 25 | 29 | 29 |

No tool trial stalled or inflicted friendly damage. This reflects the safety rule in the driver. In a deliberate mixed-Zone test the same blast damaged a companion, while a sweep reached three enemies and spared that companion. Tool ownership was controlled independently of whether the character could afford one. Actual shop draws use the same prices and preserve Mill Town’s Fire specialization.

## Support, Independents and acquisition

All new Skill alternatives use the highest defeated member’s tier budget. The pilot preserves all 12 tier budgets and leaves the rare Independent drop itself unchanged. Existing Independents can receive Skills directly. No extra AP or new source of free uses is assumed.

| 100 BP illustration | Skill Total | Purpose |
| --- | ---: | --- |
| Divided Spring | 65 | Recover two nearby patients with one Charge. Downtime offers only wounded recipients. |
| Veil of Reeds | 60 | Bolster both with Hidden, sharing the owner’s AP. |
| Linked Shields | 85 | Reactive, Recipient Only Defend. Apply one defense to each actual victim of an unresolved Attack. |
| Reaping Arc | 80 | Pick a subset in one close Zone, keeping the repeatable Attack. |
| Burst Vessel | 90 | Blast one distant Zone using equipment, keeping a precise alternative. |

A support Reaction aimed at the initiating source already applies its adjustment to the source’s recipients. The pilot avoids multiplying that adjustment by also selecting victims. Self Only, single-source triggers, automatic Reactions and unrelated movement or position changes do not receive generic targeting additions. In a controlled check, Crest paid one owner AP to oppose 73 incoming Degrees with 80 on each victim. The owner took zero and Crest still took 12 from its own vulnerability. Modifiers remain recipient-specific.

The 20 longer histories contained 145 Tag rewards, 1,877 Upgrade decisions including ineligible Skills, and 33 ordinary Skill rewards. An eligible funded alternative appeared 25 times across 14 Journeys, covering 23 Attacks and two Recovery Skills. An optional paid choice appeared 79 times across 19, covering 78 Attacks and one Recovery. Ten Skill alternatives appeared across five Journeys, including four choices for Independents. These are candidate offers across all recipients. Each was applied on a separate branch and the original command history replayed exactly. A repeated opportunity is possible since the subsequent history keeps the recorded choice. The new two-patient Skill was verified in controlled tests.

## Starting builds and Enemies

At half Health and one Zone away, one example of every starting plan made a median 74 out of 100 rolls for at least 10 Degrees on its normal opening Attack before opposition. With the same BP that fell to 63 with [2 Targets] or [Explosive 1], and 50 with [Multitarget 1]. For the 64 Basic Foe plans the corresponding medians were 74, 63 and 50. The opening check ran on every standard plan in every Enemy tier. It cannot establish late-game difficulty.

In 512 additional matched fights the Basic Foe paid for the Tag from its existing Attack. Each version faced the same 64 solo matchups and 64 partnered matchups. The driver rotated the available builds in each group. These are player wins.

| Foe’s Attack | Solo player wins | Partnered player wins | Fights targeting both |
| --- | ---: | ---: | ---: |
| Original | 42 | 34 | 0 |
| 2 Targets | 51 | 34 | 60 |
| Multitarget 1 | 57 | 52 | 60 |
| Explosive 1 | 51 | 34 | 60 |

The AI can take advantage of a second recipient. A lone player gives the Foe no second target. The test supports retaining deliberate specialist use and avoiding a blanket cost on the standard roster.

## Method and limits

The study contains 1,836 player-side battle trials plus 512 Basic Foe trials. The first comparison uses 40 unique seeds from Review 23 covering 36 plans, preferring the longer save for duplicate seeds. Each branch reopens the last actual BP-only Improvement on the tested Attack at the saved approach, holding subsequent purchases, damage, sites and opponent rolls at their original starting state. It tests a purchase decision at a fixed state. It does not simulate the entire earlier Journey with that purchase. Each solo control reuses the site seed and solo tier. On group victory the driver declines the interim bonus, follows its ordinary camping policy, collects required keys and walks to the next guardian.

The later comparison takes 20 rested parties from their first earned 150 BP band and two encounter seeds apiece. Each seed gets the same three encounter types and seven Attack versions. The two populations overlap. Outcomes are automated comparisons, with no human playtime estimates. Three stalls are counted as non-wins at 700 player decisions. No new live save format was exercised.

## Reproduction

Use Node 24. Start with fresh Review 23 panels, then run from the project root. Local output directories are ignored. The generated HTML is self-contained. Its player and Enemy CSVs contain separate sets of trials.

```sh
node scripts/review23/progression.mjs .artifacts/coverage 0 1 12 plans
node scripts/review23/progression.mjs .artifacts/longer 0 1 32
node scripts/review24/routes.mjs .artifacts/targets 0 1 .artifacts/longer .artifacts/coverage
node scripts/review24/compare.mjs .artifacts/targets
node scripts/review24/crowds.mjs .artifacts/longer .artifacts/targets 0 1 2
node scripts/review24/tools.mjs .artifacts/targets .artifacts/longer .artifacts/targets
node scripts/review24/enemies.mjs .artifacts/targets
node scripts/review24/availability.mjs .artifacts/longer .artifacts/targets
node scripts/review24/report.mjs .artifacts/targets
node scripts/review24/publish.mjs .artifacts/targets .artifacts/targets .artifacts/results
node --test --test-isolation=none scripts/review24/acquisition.test.mjs
npm run check
npm test
```
