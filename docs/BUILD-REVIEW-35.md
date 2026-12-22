# Build Review 35 · Economy, Wealth, Markets & Fusion

## Approved release · 0.8.23

**Completing the objective secures dungeon loot.** Before that point, every departure forfeits all dungeon Wealth and surviving finds, including gear given to an Independent. This replaces the reduced resale proposal below. The existing 25% resale price and remaining Uses calculation still apply.

| Event | Dungeon earnings and equipment found | Overworld earnings since departure |
| --- | --- | --- |
| Leave early through an exit | Forfeit | Bank |
| Flee or accept a Consequence before completion | Forfeit | Forfeit |
| Complete the objective | Secure immediately, including the 30 Wealth payout | Remain at risk until safe return |
| Flee or accept a Consequence after completion | Keep | Forfeit |

Traders spend only secured Wealth. Gear is usable during a visit. Purchases, permanent combat Rewards and Improvement marks survive departure. No refunds for spent Uses. The Journal lists unsecured loot and the exit names the losses. Completing the dungeon still restocks town Markets once. Only a completed dungeon followed by a safe return grants Training and Improvement.

New Rattled Flaws choose lasting Actions and Reactions or fall back to Initiative. Markets explain blocked sales and transfers. Fusion warns about losing the party’s final Attack and shows changes in Training fees. Earlier saves preserve purchases, completed returns and accepted Flaws. An active visit uses the completion rule when play resumes.

### Release checks

Run `node scripts/review35/release.mjs` for the five-retreat route across 64 starting archetypes and both entrances. In 640 unfinished visits, 8,288 Wealth and 1,000 finds produced **zero retained Wealth and zero retained items**. No early visit granted Training or refreshed a Market. Fourteen histories passed an additional export and replay check.

Run `node --test --test-isolation=none tests/spoils.test.ts` for individual transactions and departures. In seed 0, retreat after the guardian forfeits 5 treasure Wealth, 10 combat Wealth, Rainfall Tonic and Radiant Shroud. Completing the Seal instead secures all four and 30 Wealth. The character has 145 Wealth even after fleeing another encounter.

## Historical study · 0.8.22 · 85ccf8c

The following measurements and proposals describe the pre-release game. Use the approved rules above for current behavior.

### Original proposal

**Keep the treasure and the safe exit. Change what found equipment sells for.** A 150 BP tool costs 700 Wealth in town. Finding one in a Cracked Stone currently gives the player a choice between using it and cashing in 175 Wealth. A first dungeon clear with one victory pays 40 before treasure. This is why a run with no fighting can outpay a successful clear.

I recommend three changes for approval.

1. **Value found gear at 20% of BP on sale.** A 150 BP find would sell for 30 Wealth. Keep purchases from Markets and traders at 25% of their shop price. Prorate each part for remaining permanent Uses and round the group total up once. Preserve immediate use, transfers, Charges, loot quality and the right to retreat.
2. **Make Rattled target lasting Actions and Reactions.** Exclude Transferable, limited Uses and No Reset equipment from new targets. With no eligible Skill, keep the existing Initiative fallback. Retain the full 55 FP consequence. For existing conflicts, use the same transaction check for preview and confirmation. Explain the dependency before offering a sale or transfer. Preserve recorded decisions. Do not silently change an accepted Flaw.
3. **Show concrete losses.** Show the remaining balance on a purchase. In Fusion, flag when the secondary is the party’s last Attack, including Independent Skills. Keep the choice legal. For a dependency that really prevents the action, name the affected Skill and requirement in plain language. Keep Training, Fusion, Flaw treatment, prices, starting Wealth and the restock trigger unchanged.

The resale change still allows repeated trips. It reduces their payoff without tracking optional records. An item needs a durable source distinction for pricing. A release would have to preserve that distinction through transfers, attachments, Independent Fusion and replay. Purchases, older saves and non-treasure Rewards should keep their existing treatment. No such metadata has been added to the game.

## What the player earns and risks

- New characters start with **100 Wealth**. Consecutive victories pay **10, 15, then 20** each, with a single payout for a group. The final objective grants **30**, once. Chests can yield gear. Cracked Stones try to grant gear. Duplicate personal items and coin draws give **5–15** Wealth.
- An ordinary exit banks earnings, also on early return. Flee and Consequence remove unspent expedition earnings. The character retains purchases and surviving equipment. Death ends the Journey. Combat bonus offers were declined during these comparisons.
- Tested 39 trader visits followed by Flee, 31 with an actual purchase. All balances followed the earnings-first rule, including 438 Wealth of expedition income used at traders. For example, seed 1, first draft, Belfry, earned 13 then spent 100 on Gatekeeper Clasp. Flee left 13 in the bank and the Clasp in inventory. Five sampled histories replayed exactly.
- Three Downtime Scenes and free town Rest remain available. Only completing a dungeon and returning safely leads to Training followed by Improvement. **Training comes before the Market.** Gear found on a trip cannot be sold to pay that trip’s Training bill.

## Matched opening decisions

Each of 64 player archetypes used its first matching draft, drawn from 41 world seeds. Each draft tried the first Belfry and Kiln, for 128 matched starts per route. All 512 attempts faced a guardian. These are paired comparisons under one policy. Drafts sharing a world are correlated. The counts are not predictions of a human win rate.

| Route | Clears | Changed to win / loss vs direct | Median cash at Training | Median full Training fee | Could train all on clear |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct, save the money | 79/128 | — | 140 | 60 | 79/79 |
| Gather every treasure | 103/128 | 26 / 2 | 165 | 60 | 103/103 |
| Buy the local tonic, go direct | 99/128 | 22 / 2 | 90 | 60 | 63/99 |
| Fuse an Attack, go direct | 94/128 | 25 / 10 | 90 | 50 | 94/94 |

The driver uses legal movement and the same combat decisions in all trials. It knows destinations, approaches treasure by distance, avoids optional fights and does not simulate real-time reading or wandering. The Fusion policy takes the first feasible Action Attack and searches the roster backwards for a secondary without Attack, Defend or Independent. It takes the BP increase without changing Tags. This is one reproducible choice, not a search for an optimal sacrifice. No encounter hit the 350-decision stop.

**Buying can be worthwhile.** The tonic route spent a Use in 75 attempts. The 20 and 50 Wealth tonics left enough to train every eligible Skill in all 54 successful attempts at those prices. Of 45 clears with the 100 Wealth tonic, 36 could train only a subset. The player can still make progress from Critical marks without paying. Sell prices alone will not remove this tradeoff.

## Where resale dominates

Every draft made five consecutive first-floor trips at each entrance. The 128 histories cover 640 visits. Each drained the floor, collected all accessible treasure, returned safely and sold every piece of equipment. No victory, Training or Market refresh occurred. Coins yielded **8,238** Wealth. Selling 1,000 items yielded **56,088**, or **87.2%** of total earnings. Just 235 items at 125 or 150 BP accounted for 34,243 of the sale proceeds.

For comparison, each draft also made five successive attempts at one entrance, alternating the location across drafts. The driver took all treasure, fought the required encounters, accepted Consequences, returned to town, trained unmarked Skills in inventory order up to the available balance, took BP-only Improvements, sold legally sellable items and rested. This sample includes losses. A blocked sale contributes zero. All figures below are median gains **above the starting 100**, rounded to the nearest half where needed.

| Found-item sale rule | Five early returns | One successful full exploration¹ | Five attempts after Training | Early histories able to pay 550² |
| --- | ---: | ---: | ---: | ---: |
| Live · 25% of shop price | 476 | 228 | 854.5 | 69/128 |
| 10% of shop price | 220 | 129 | 371.5 | 0 |
| Current with a 20 ceiling | 206.5 | 119 | 301.5 | 0 |
| 25% of BP | 215.5 | 126 | 336 | 0 |
| **20% of BP** | **184.5** | **114** | **274** | **0** |
| 10% of BP | 129 | 94 | 170 | 0 |
| Coins alone | 63 | 65 | 58 | 0 |

¹ 103 successful first attempts, including sale proceeds, skipping paid Training. ² Includes starting Wealth. This measures affordability, regardless of whether the character has a Flaw. The interactive study contains all 12 models.

**Why one-fifth.** The median payout on the first combat-free visit falls from 82 to 37, just below one direct clear’s 40. A larger tool still sells for more than a small one. An equal-weight check using one median per world gives 186 over five trips, close to 184.5. At one-tenth BP, nine of 64 explorers still lacked 200 after five attempts, compared with two at one-fifth. A flat ceiling makes a 50 BP find and a 150 BP find sell for the same amount once both reach it.

**The tradeoff is real.** Five early trips took about 205 seconds of movement at nominal speed. Five fuller visits took about 394 seconds. Under the proposal, the median net gain per minute of walking is still about 53 on early returns and 41 after Training on full attempts, or 80 before Training. This excludes combat and menu time. The advantage of completing a dungeon is progression, fresh stock and more Wealth per visit. Farming remains possible. The observed median sale income after a failed treasure attempt also drops from 67 to 25.

## Follow-up tests

Repriced the exact sales at each of 12 rates with Training debited first. Then replayed the 320 continuing visits through the actual Journey engine twice in isolated Node processes. No equipment in these experiments was purchased or accepted from a bonus. All sold items originated as treasure.

| Five-visit replay | Clears | Blocked sale attempts | Total spent training | Median net Wealth | Could afford a 200 / 450 / 700 tool at the end |
| --- | ---: | ---: | ---: | ---: | ---: |
| Live | 270 | 35 | 15,360 | 854.5 | 64 / 62 / 51 |
| 20% of BP | 270 | 35 | 15,360 | 274 | 62 / 16 / 0 |
| Plus lasting Rattled targets | 273 | 0 | 15,530 | 274 | 62 / 16 / 0 |

Price alone matched every projected final balance, clear, Training payment, Flaw, use count and movement total. With both changes, three outcomes flipped to clears and none flipped to losses. There were no Training shortfalls in these runs. Spending all spare money at the Market would change those results.

**How long would saving take?** I extended the combined proposal to ten attempts for every draft. All 320 overlapping visits exactly matched the shorter test. The full series produced 578 clears in 640 attempts, no blocked sales, no combat timeouts and no unaffordable Training choices. This is an optimistic savings case. Players kept all remaining Wealth, sold spare equipment, never bought tools or treatment, and always knew the treasure locations. They could choose to buy earlier by skipping some Training.

| Attempts per character | Median balance | Can pay 200 | Can pay 450 | Can pay 550 | Can pay 700 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 155.5 | 11 | 0 | 0 | 0 |
| 2 | 213 | 41 | 0 | 0 | 0 |
| 5 | 374 | 62 | 16 | 3 | 0 |
| 7 | 467 | 64 | 37 | 18 | 2 |
| 10 | 625 | 64 | 58 | 48 | 21 |

The top tool becomes a long-term purchase under this rule. Its price can also be out of reach by the time the shelf refreshes. A first tool remains attainable with early savings. I would keep the price ladder for the next playtest and watch whether the most expensive stock ever feels worth saving for.

## Markets

The three slots are a charm at 50/75/100 BP, a five-use tonic at 10/25/50 BP and a tool at 100/125/150 BP. Some town shelves substitute Unweave at 100 BP. Shops use a snapshot of permanent Skills at restock. The two town styles favor different tools. A Market refreshes once when a dungeon is completed, before the lift returns the character to town. Rest, a victory, Fusion, selling, retreat and Flee do not refresh the town. A trader’s sold slots persist on its floor for that visit. Re-entry generates a fresh visit.

Across **1,024 opening shelves** in 16 towns, 324 had an affordable charm, all had an affordable tonic and none had an affordable tool. Actual opening-town buy and sell checks covered 79 affordable slots. Reselling never reopened the purchased slot. The study also generated seven future cycles per town with Builds held constant. Across 7,168 comparisons, 4,674 repeated at least one name in the same slot, 189 repeated all three names and nine repeated every detail. The 8,192 shelves contained 12 charm names, three tonic names and 35 tool names. A familiar item by itself does not imply a broken restock.

Shop prices follow twice the progressive Learning cost per purchase. The first 100 BP cost 2 per BP, the next 50 cost 10 each and the following 50 cost 50 each. Equipment is Transferable and cannot Improve. Permanent Uses reduce resale proportionally. Charges are distinct. Attached pieces are priced individually and the final sum is rounded up once after proration. A 25 BP tonic with five through one Uses left sells for 13, 10, 8, 5 and 3 Wealth today.

## Flaws and transaction safety

A personal Rattled costs 55 FP. Removing it costs 550 Wealth. A 5 FP reduction costs 50, followed by 500 for the remaining 50 FP. Controlled treatment tests matched both totals. One relief Reward also clears it. Independent funding Flaws stay ineligible.

**The Market can offer a transaction the rules reject.** Eleven of the 25 unsuccessful treasure attempts had this issue. It is separate from Owned at traders.

| Reproduction | Observation |
| --- | --- |
| Seed 1, draft 1, Belfry | Rattled names Acid Crook. The Market offers 50 and accepts the confirmation, then shows a raw missing-dependency error. The 275 balance remains unchanged. Reproduced on desktop and emulated landscape phone. |
| Seed 15, draft 3, Kiln | Rattled names Radiant Shroud. Direct sale fails. Give it to Crest and sell from Crest for 50. Replay retains a Flaw naming an absent item. |
| Seed 19, draft 2, Kiln | A controlled final-use Downtime check consumed Dewdrop Tonic. The Flaw still pointed at the missing item. Only starting damage and the Uses counter were set for this boundary check. |

In 4,096 controlled consequence draws with an opening tonic, 865 selected that tonic. Restricting targets to lasting Skills reduced that count to zero at unchanged FP. This is a stress case with a tonic supplied to every character. It does not measure the overall prevalence of the issue. For old Journeys, explicitly decide how to handle names already attached to consumables. I recommend preserving accepted Flaws and their existing bindings, showing the conflict before sale, and allowing normal expenditure of the last Use. Preventing new temporary bindings avoids imposing a new permanent penalty on an existing save.

## Fusion and advancement

The price is five times the **primary’s current Training fee** per pair. The resulting primary gets the rounded-up average BP plus 25 and must improve. Sacrificing a secondary removes its purchase and marks. A BP-only choice remains legal. Independent bodies must fuse with Independent bodies. Pair their eligible Skills one to one, charge per primary, show unpaired losses and keep the primary’s Flaws. Equipment and its use counts follow their owner as applicable. Purchases with Reward Tags cannot serve as ingredients. The release suite also exercises attached items, Independent pairs, repeated costs and Upgrade choices.

Across 1,840 ordered opening pairs with matching owner and type, 1,785 were legal. The other 55 would remove a required dependency. Every legal pair cost 50 and yielded one 125 BP Skill for two 100 BP ingredients. The median net change in owned BP for such a pair is −75. The hidden five-purchase average only moved from 100 to 105. Across 53 drafts, **257 legal pairs** could remove the last Attack with a BP-only result. For Glass Diver, keeping Slip the Surface and consuming Shard Knife does that. The existing preview lists lost names. Add the concrete consequence alongside them.

| Primary before | Train | Fuse | Equal-BP result | Train after |
| ---: | ---: | ---: | ---: | ---: |
| 100 | 10 | 50 | 125 | 10 |
| 125 | 10 | 50 | 150 | 50 |
| 150 | 50 | 250 | 175 | 50 |
| 175 | 50 | 250 | 200 | 250 |
| 200 | 250 | 1,250 | 225 | 250 |
| 250 | 1,250 | 6,250 | 275 | 1,250 |
| 300 | 6,250 | 31,250 | 325 | 6,250 |

These are price checks, not achieved high-tier progression. The next fee can rise fivefold even when Fusion itself is cheap. Display it before commitment. Training and Improvement still require a clear. Health and Stamina share one fee and one mark. Before any Critical marks, 56 drafts require 70 for full Training and eight require 80.

## Reproduction

Use the 0.8.22 game source at `85ccf8c` with the accompanying `scripts/review35` folder and Node 24. The engine, UI and all generated assets remain unchanged. Run from the repository root after installing the locked dependencies. Browser checks require Playwright Chromium or CHROMIUM_PATH. Intermediate tables go to `.artifacts/review35/`.

```sh
node scripts/review35/audit.mjs
for first in 0 16 32 48
do
  last=$((first + 16))
  node scripts/review35/routes.mjs "$first" "$last"
  node scripts/review35/routes.mjs "$first" "$last" --campaign
  node scripts/review35/isolate.mjs "$first" "$last" --campaign
  node scripts/review35/isolate.mjs "$first" "$last" --campaign --durable
  node scripts/review35/isolate.mjs "$first" "$last" --campaign --durable --ten
done
node scripts/review35/probes.mjs
node scripts/review35/measure.mjs
npm run build
node scripts/review35/browser.mjs
```

Primary references include the [designer decisions](../AGENTS.md), [pinned sources](../SOURCES.md), [dungeon rewards](../src/dungeon/expedition.ts), [journey commands](../src/journey/journey.ts), [Market](../src/journey/goods.ts), [gear generator](../src/journey/equipment.ts), [Consequence](../src/rules/combat.ts), [Training](../src/rules/advancement.ts), [Fusion](../src/rules/progression.ts) and [party validation](../src/rules/party.ts).
