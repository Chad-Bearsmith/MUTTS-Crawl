# Build Review 47 · Combat Wealth, dungeon rewards and Equipment Fusion

**Approved for 0.8.30.** The baseline for this review was 0.8.29. The changes preserve the Equipment price curve, resale rate, Market refresh rules, BP Power exclusions and training prices from Review 46.

## Wealth

Use the defeated Enemy’s actual tier budget. For each original Enemy, subtract the 100 BP price from its tier’s Equipment price, divide by 40, round to the nearest whole number and add 10. This aims for roughly ten direct high-tier clears per same-band purchase. The streak multiplies the entire encounter by 1, 1.5 or 2, rounding once. A patrol gives one win, one Reward roll and no extra Wealth for summoned units. The encounter preview and settlement use the same roster.

| Tier budget | First win | Second | Third onward | Objective | Equipment |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 10 | 15 | 20 | 30 | 200 |
| 125 | 16 | 24 | 32 | 48 | 450 |
| 150 | 23 | 35 | 46 | 69 | 700 |
| 175 | 54 | 81 | 108 | 162 | 1,950 |
| 200 | 85 | 128 | 170 | 255 | 3,200 |
| 225 | 241 | 362 | 482 | 723 | 9,450 |
| 250 | 398 | 597 | 796 | 1,194 | 15,700 |
| 275 | 1,179 | 1,769 | 2,358 | 3,537 | 46,950 |
| 300 | 1,960 | 2,940 | 3,920 | 5,880 | 78,200 |

The final guardian sets a dungeon’s budget at entry. The objective grants three first-win payouts and a cash chest grants 50–150% of one first-win payout in ten percentage point steps. The objective, treasure and victory amounts all remain at risk until completion. Early returns forfeit all dungeon earnings and found items. A completed objective secures the finds and restocks town Markets once.

## Equipment

- The current shelf stays fixed until the next clear. Old visits without a recorded guardian budget keep their previous payouts and stock through exit. Historical commands replay on the original economy. Current state saves preserve the visit, trader preferences, sold flags and pending Upgrade.
- Keep existing rolls through 150 BP. Above 150, Markets and traders roll a higher tool slot 85% of the time and independently raise either the charm (40%), the consumable (20%) or neither. Raised slots use the current band or one or two bands below it with 50/25/25 weights. A lower-priced slot remains available. Special fixed offers retain their own budget.
- Towns use the permanent party’s band at restock. Dungeon traders and finds use the visit’s guardian budget. Finds raise charm, consumable and tool slots independently at 40/20/60%. The raised draw weights the current band and the next three lower ones 1/2/2/1, with a 100 BP floor.
- Ordinary purchases and fixed Independent bodies can reach 300 BP. Linked sets divide the rolled BP between the original supporting piece and the main Skill. Each piece retains its individual price. No Equipment contributes to BP Power.

## Fusion

Choose two secured durable Equipment roots belonging to one owner. Exclude [N Uses], standalone attachments, purchased Independent bodies and their bound personal Skills. Refreshable Charges are eligible. Permanent Skills still fuse separately.

Average the two main Skill budgets, round up, then add 25 BP. The result must improve the kept item. The 300 BP ceiling applies to generation only. Keep the primary’s attachments at their current BP. Consume the other item and its attachments. Show the loss before confirming.

A single optional Upgrade can add or remove Tags under the existing mandatory Tag rules. Preserve [Transferable], [No Improvement], attachment links and the core Damage type or Boon that a linked set needs. Block Shared copies. An existing negative cost may stay unchanged or move toward zero. The item still cannot earn ordinary Improvement, Training or Tag Rewards.

The Equipment fee is the greater of five times the primary’s current Training rate and the increase in immediate resale value over both original sets. The 275 + 300 example makes 313 BP. The normal 6,250 fee would create 2,325 extra Wealth on immediate resale, so this combination costs 8,575. Two 300 BP items make 325 BP for 31,250.

## Earnings per successful dungeon

Medians from 1,024 generated visits per band across both dungeon layouts and all 64 starter archetypes. Each visit starts without a streak. Direct counts the required guardians and objective. Search adds all treasure. Sell adds resale of unused finds. Full adds all optional encounters to Search and Sell. The 0.8.29 comparison uses the same maps, with Search and Sell under the old economy.

| Party band | Direct | Search | Search + sell | Full | 0.8.29 search + sell |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 40 | 66 | 214 | 327 | 214 |
| 125 | 64 | 97 | 241 | 376 | 210 |
| 150 | 92 | 146 | 288 | 490 | 209 |
| 175 | 216 | 313 | 508 | 883 | 218 |
| 200 | 340 | 527 | 852 | 1,555 | 219 |
| 225 | 964 | 1,301 | 1,883 | 3,379 | 213 |
| 250 | 1,592 | 2,388 | 3,809 | 6,578 | 213 |
| 275 | 4,716 | 6,485 | 8,915 | 15,974 | 209 |
| 300 | 7,840 | 11,673 | 16,663 | 31,753 | 209 |

At the 300 BP band a 78,200 purchase takes approximately ten direct clears, seven with every treasure and the gear kept, five with the finds sold or three with every fight and sale. These are conditional affordability comparisons. They assume success, no other spending and no starting balance. They do not predict survival, time played or the next shelf. 520 of 1,024 top-band Markets offered at least one main Skill at 300 BP. 90 of those 1,024 generated dungeon visits contained a collectible 300 BP find.

## Reproduction

Run from the repository root on Node 24, using a local production build and isolated browser profiles.

```sh
mkdir -p .artifacts/review47
node scripts/review47/economy.mjs > .artifacts/review47/economy.log
node scripts/review47/fusions.mjs
node scripts/review47/patrols.mjs
node scripts/review47/routes.mjs 0 20
node scripts/review47/routes.mjs 0 20 --expanded
node --test --test-isolation=none tests/review47.test.ts
npm run build
CAPTURES=.artifacts/review47 npm run test:browser -- tests/review47.spec.ts --workers=1
node scripts/review47/report.mjs
```

The 40 route tests use synthetic high-tier parties and a simple scripted combat policy. Six completed, 32 ended unsuccessfully before the decision limit and two used Flee at 500 decisions (expanded cases 1 and 11). The tests also branch into 40 voluntary exits. Check settlement, reload, resale, trader stock and forfeiture separately from balance. The Fusion study covers 320 pairs, including 38 with linked pieces, 12 results past 300 BP and all 1,280 choices including skips.

## Verification

- TypeScript, production build and 421 rules and save tests passed. Vite still flags large bundles. The local browser suite covered all 95 cases across runs. The initial parallel run timed out on the four-Enemy import (seed 23) and needed a retry for the landscape phone (seed 3). Both passed with a single worker. All four price and Fusion cases passed again after the final selector changes.
- Packaged play passed in stages. The guardian check caught a shortened objective message on the phone (seed 0). Restored the original text and checked it together with the +10 victory and +30 objective previews. Desktop and emulated phone checks covered offline startup, touch controls, import, export, mid-combat resume, Town Lift and training. Regional checks included 576 completions and 6,912 replacements. No physical handset or live deployment was tested.
- Single, same-tier pair, mixed pair, trio and four-Enemy overworld victories matched the displayed amount and advanced the streak once. Partial retreats in all four group cases paid nothing. Run `node scripts/review47/legacy.mjs` with the optional Review 45 archive to verify all 1,024 checkpoints and their reconstructed Review 46 shelves through export and import.
- The downloadable calculator uses the measured distribution for each route. Tested all nine bands, route switching, quote changes and all three captures in 1,080 and 390 CSS pixel layouts.
