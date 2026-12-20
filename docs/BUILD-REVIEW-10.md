# Build Review 10 · Rewards, Upgrades and equipment

**Approved for the next playtest with the three-choice Upgrade rule.** The [Skill & Build Design Guide](BUILD-DESIGN.md#growth-belongs-to-the-player) applies to all three. The player can build on a strength or take the character in another direction. No starting plan becomes a class, lock, persistent preference or new progress record.

## A choice in play

After the first victory in seed 196, Build 3, Rowan can take Mist Mantle for concealment and Bane removal or Lifeline for a limited rescue. Switching the recipient to Latch shows Second Spring for passive recovery while Wounded or Turn the Tide for a free defensive Reaction that can remove a Bane. The player can compare all four, take **one** or decline. The name on the confirmation button identifies the recipient. Reloading does not reroll the offers.

In seed 1, Build 1, Training Halo Dust in isolation rolls +2 BP. Its options are another Zone of reach, Immobile or Fire. Adding Fire costs 5 BP since the Attack already deals Radiant. Its printed Total changes from 55 to 52. On the test shot, Radiant rolls at 64 with Advantage and Fire rolls at 52 normally. Each use selects one type. The extra option may help against resistance, but keeping the original Attack at 57 is also reasonable. A funded second Damage type instead gives 5 BP and keeps the original Total.

## Victory and ownership

A victory still pays 10, then 15, then 20 Wealth as the streak grows. The [bonus draw](../src/journey/goods.ts) is unchanged. Of 200 equally likely outcomes, 150 pay only the regular Wealth, 40 offer a funded Tag, 9 offer a permanent Skill and 1 offers a new Independent. The separate 1% relief roll needs an eligible personal Flaw. Previewing an alternative never changes the draw or grants another purchase.

The designer requested Enemy-tier BP. The approved rule uses the defeated Enemy's [per-Skill ceiling](../src/rules/creation.ts). Read the tier from the actual solo encounter. Do not use the player's level, streak, current town or a value supplied by the reward button.

| BP per rewarded Skill | Foe | Elite | Boss |
| --- | ---: | ---: | ---: |
| Basic | 100 | 125 | 150 |
| Heroic | 150 | 175 | 200 |
| Legendary | 200 | 225 | 250 |
| Mythic | 250 | 275 | 300 |

- A permanent Skill goes to the chosen player or Independent. It belongs to that owner, can subsequently improve and does not recalculate the companion's original creation budget. No nested Independent or double grant is possible.
- A new Independent uses the same tier ceiling for the body and one starting Skill. One or two exploitable Amplify Flaws fund the starting Skill with exactly the required FP. The owner receives no credit. Later rewards have no new Flaw cost.
- [The primary draw](../src/journey/prizes.ts) considers current purchases and Shared coverage. Missing Defend has weight 5. Regeneration has weight 6 without Recover and 2 with it. A limited control Attack has weight 6 when it can fill missing reach. It uses an existing Damage type at uncovered distances only. Role weights are relative to the remaining eligible list.
- The second Skill comes from a separate draw of self-contained tactics. Examples include Vanishing Step, Rally at Dawn, Pocket Sand and First Light. Pocket Sand is a free, targeted counter that Blinds an attacker. It requires the user to be targeted and has a cooldown. It does not duplicate the main Damage roll.
- For new Independents the weights for guarding, supporting, healing and guarding with cleansing are 5, 5, 5 and 3 before exclusions. The companion gets a free use. Trigger, distance and cooldown still matter. The second preview excludes the first purchase. The choice is optional if the legal pool runs out.
- Where possible a Tag Reward has two previews. The first draws an eligible purchase without replacement and picks from its validated offers. The other searches separately for a change of tactics. The player sees the affected purchase and resulting Training price before committing. Evolution remains optional.

## Improvement and Fusion

[The offer generator](../src/rules/growth.ts) uses the same purchase compiler and dependency checks as confirmation. Ordinary Training, marking, Improvement gains, Fusion pricing and ownership are unchanged. Universal Skills still receive BP only.

- Roll three distinct Tag choices whenever at least three are legal in Crawl. If fewer are legal, show them all. The BP-only choice stays separate. A paid offer that maintains or improves printed strength gets triple weight. After selecting an option, reduce weights in its category to one third, rounding down to a minimum of one. Prefer one different tactic where available, such as a second Damage type, concealment, damage resistance or removing a Bane or Boon. General Hinder and Misfortune remain eligible at 40 BP each.
- Show the result for every offered choice and for keeping the gain. The player may decline additions, remove a legal Tag or explicitly accept a proposed exchange. A proposed trade never silently removes a Tag. Each Skill pays for its own added Tags. There is no second Upgrade fee.
- The first pass prefers active Skills that retain at least 75% of the original Total and at least 40, or the old Total when already below 40. It favors Passives that retain at least 80% of Magnitude, lose at most two and keep at least one. It favors bodies that retain two thirds of their Total, keep at least 25 and have a base Threshold above current damage.
- These preferences rank the first choices. If the menu is short, search the full supported solo pool for direct additions, then explicit one-Tag exchanges. Check the actual BP cost, structure, ownership and dependencies for each choice. Prefer different Tag families. Distinct mechanical bindings count, but changing the narrative of Compel counts only once. Filled slots come after the existing recommendations so saved choice indices retain their meaning.
- In seed 84, Flicker starts at a base Threshold of 120. It can keep +2 BP to reach 126 or exchange Detached for Summon, Reset or Autonomous 1. The respective Thresholds are 81, 81 and 6. The player can inspect the tradeoff and decline. The preview warns if an Upgrade would immediately cause Defeat.

## Equipment

[Stock](../src/journey/equipment.ts) uses the same three prices and positions for shops and dungeon inventory wherever those slots are used. Accessories cost 50, 75 or 100 BP, five-use tonics 10, 25 or 50 BP and tools 100, 125 or 150 BP. Wealth costs twice progressive Learning Cost. Equipment stays Transferable and has No Improvement. Resale and use tracking are unchanged.

A tool can pin, Blind, strip a Boon, guard, move or rescue. Signets can support typed tools. Other accessories can support Stamina, Health, Defend, Recover, Move or Bolster. One in three non-Mill tool draws ignores Build fit to allow experimentation. Mill Town favors Fire. Buying, selling or lending gear does not feed the equipment back into the selection logic. The five-use tonic can also serve as a limited Downtime Recovery Skill.

## Evidence

The menu audit uses all three drafts for 256 seeds, with the same rolls for both versions. It forces each prize category separately to check contents. These counts are not encounter drop frequencies.

| Controlled check | Before Review 10 | Initial Review 10 | Approved rule |
| --- | ---: | ---: | ---: |
| Upgrade menus | 4,649 | 4,649 | 4,649 |
| Menus with three choices | 4,617 | 2,778 | 4,649 |
| Suggested additions | 13,915 | 10,722 | 13,947 |
| Menus with a suggested Total below 25 | 1,723 | 0 | 755 |
| Menus offering no addition | 0 | 377 | 0 |
| Nonempty menus where every addition lowers printed strength | 4,600 / 4,649 | 3,951 / 4,272 | 4,328 / 4,649 |
| Funded primary Tags preserving printed strength | 768 / 768 | 768 / 768 | 768 / 768 |

The approved revision filled the 1,871 menus that had fewer than three options in the initial review. 3,615 menus offered at least one of the additional tactical options. 787 individual choices required an explicit exchange. A separate 768 newly awarded Independent bodies also had three choices apiece. The audit applied every one of the 16,251 choices on a separate copy, checking the resulting Tag and unchanged dice state. It excludes further manual removals. The lower Totals are intentional possibilities. Keeping the BP is always available.

All 768 starts had a second legal preview in each tested prize category, including when granting a Skill to an existing companion. All 768 alternate funded Tags preserved printed strength. None of the 145 primary ranged Attack Rewards overlapped the existing Action Attack distances. The audit sampled 48 distinct equipment names. A long-sequence test gave one party 45 successive Skill Rewards interleaved with Tag draws. The generator has a finite repertoire. A very developed Build can eventually receive another separately charged rescue.

The combat test used 72 matched starts, 16 player plans and 10 Basic Foe plans. It ran each matchup eight ways. It encouraged the added purchase when usable and preserved the Enemy AI. All 576 fights finished within the limit.

| Loadout | Wins out of 72 | Fights explicitly using the new purchase |
| --- | ---: | ---: |
| Starting Build | 41 | — |
| First Skill | 46 | 14 |
| Alternate Skill | 41 | 56 |
| First companion | 52 | 52 |
| Alternate companion | 54 | 57 |
| First companion plus first personal grant | 55 | 38 |
| First companion plus alternate personal grant | 51 | 47 |
| Third equipment slot alone | 49 | 68 |

Passive benefits do not count as explicit uses. All 191 uses of the two new companions' starting Reactions were free. These comparisons check function, not optimal player strategy. They do not model affordability, long-run pacing or higher-tier balance. The companion-plus-grant cases include two rewards. No higher-tier Enemy was retuned.

## Verification and replay

The designer approved the final implementation after the three-choice revision. Type checking, 274 automated tests, 56 browser tests and the packaged Journey checks passed locally. This approval covers the next playtest. Publication is tracked separately in [Milestone 9](PLAN.md).

Run from the project root under Node 24. Chromium tests need the packaged build.

```sh
npm run check
npm test
node scripts/review10.mjs 256 prior
node scripts/review10.mjs 256
node scripts/review10-play.mjs 72
npm run build
npm run test:browser
npm run test:playable
```

[Rules tests](../tests/growth.test.ts) cover the twelve tier budgets, recipient choices, pending offers, equipment, training, transfers and repeated replay. [Browser tests](../tests/interface.spec.ts) exercise actual recipient, market, Tag and exchange controls. Journey v15 rejects old saves because the encounter and guardian rules change their replay.
