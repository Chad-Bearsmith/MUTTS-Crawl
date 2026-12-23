# Build Review 53 · One Flaw per Bane

**Approved for 0.8.32.** The baseline was MUTTS Crawl 0.8.31 at `c49bb5e`. All characters started fresh.

## Decision

Use one personal Flaw per Bane and target. Each repeat adds 1 Magnitude with no extra weighting or cap. Keep the existing prices, eligible families and priority for new Banes. Both experimental preferences for smaller Magnitudes were declined.

Spending 50 Wealth now has a predictable effect on the personal Flaw. Repeated losses can still concentrate on a single Bane. Favoring lower Magnitudes reduced that concentration in the stress test, but Coin Diver cleared exactly the same 29 visits in the matched 100-visit runs. Players can choose which Flaws to treat.

## Rules

- Use one personal Flaw for each Bane and its specific target. Amplify Fire and Amplify Cold are distinct. Two injuries causing Amplify Fire refer to one Flaw even if they have different causes or names.
- Prefer an eligible Bane the character does not yet have. Respect the normal defeat evidence, protections for the character's Skills and Initiative selection. If a repeat is chosen, keep the original name and all Tags, even when the original activation condition is currently false.
- Show the old and new Magnitude before acceptance in combat and Downtime. Only acceptance adds 1 Magnitude, 5 FP and 50 Wealth to the full removal price. Cancelling Death leaves the same offer pending. No BP is granted. The returning character has a single purchase, condition and entry in View Build.
- Pay 50 Wealth to reduce Magnitude by one down to 5. Full removal costs 10 Wealth per FP or one Relief Reward. A prior reduction lowers the remaining paid price by 50. A later free removal does not refund prior spending.
- Full removal clears the Flaw completely. A later Consequence can roll that Bane with new Tags and Magnitude. A test removed a conditional Amplify Fire at Magnitude 9 and rolled an unconditional Amplify Fire at 11.
- Enemy Flaws, Independent funding Flaws and temporary combat conditions stay separate. The change does not alter BP Power or the price formula.

## Dungeon visits

The automation started seven characters and repeated four of those starts to compare spending. It rotated among eight dungeons, sought treasure, fought mandatory guardians, trained and rested. It fled prolonged fights when allowed after 80 combat choices. Totals cover 372 visits across 11 runs, plus a separate 100-visit experiment. These are reproducible routes for testing the rule. Clear rates depend on the tactics, build and route.

| Untreated character | Visits | Clears | Fled | Consequences | Repeats | Final Flaws | Highest Magnitude | Wealth left | Wealth to clear all |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Coin Diver | 100 | 29 | 7 | 64 | 51 | 13 | 22 | 211 | 8,950 |
| Rope Maker | 40 | 1 | 13 | 26 | 10 | 16 | 18 | 107 | 8,400 |
| Bell Jumper | 40 | 23 | 7 | 10 | 1 | 9 | 12 | 5 | 4,400 |
| Moor Strider | 24 | 17 | 3 | 4 | 0 | 4 | 12 | 596 | 2,400 |
| Beacon Thief | 24 | 11 | 4 | 9 | 0 | 9 | 17 | 135 | 5,200 |
| Storm Glass | 24 | 10 | 7 | 7 | 0 | 7 | 19 | 564 | 3,600 |
| Reed Piper | 24 | 20 | 0 | 4 | 0 | 4 | 11 | 517 | 2,100 |

Coin Diver cleared 27 of the first 50 visits and just two of the last 50. The repeat preference changed the first offer on visit 56 and lowered the final peak from 22 to 18. The same 29 visits ended in clears. The removal bill and Wealth were identical. This gives us a reason to limit concentration, while leaving the underlying late losing streak unexplained. Rope Maker struggled before the first repeat on visit 17. Consolidation alone cannot ensure recovery from a difficult route.

## Recovery checks

I tested every one of the 62 personal Flaws in the untreated endings separately. Controlled balances let me check paid removal and one free Relief on each. Both paths cleared the same purchase. Sixty-one could be weakened. The last was already at Magnitude 5. Across 11 Damage Values from healthy to almost defeated, all 61 had an active sample and fell by exactly one at every active sample. Inactive conditions stayed inactive. Temporary effects from other sources can still change a combat total.

Using only the Wealth actually left at the end, Coin Diver could afford four reductions, leaving 11 Wealth. Alternating between Frayed Nerves and Loose Thread brought the largest Magnitude from 22 to 20. The cheapest full removal was 350. Rope Maker could afford two reductions, bringing Open Scar from 18 to 16. Bell Jumper could afford none.

For the four matched 24-visit starts, treatment spent available Relief on the most expensive Flaw and bought the cheapest affordable removals after Training. These runs had no repeats, so this comparison measures ordinary treatment.

| Policy across 96 visits | Clears | Flaws left | Paid | Relief used | Wealth left | Wealth to clear all |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Save surplus | 58 | 24 | 0 | 0 | 1,812 | 13,300 |
| Treat after Training | 55 | 19 | 1,300 | 2 | 463 | 10,400 |

Three paid removals and two free removals lowered the total number of Flaws. The four runs are too few to infer a combat advantage. Earnings and Training costs diverged as play continued.

## Controlled accumulation

Each of 64 starting archetypes received the same sequence across the four rules for that archetype. These are simulated defeat circumstances that vary damage, Skill use, effects and failed Rest. The cases force 100 Consequences without treatment and cover 14 families. They do not measure natural defeat frequency. Each next selection uses the build resulting from the previous decisions.

| After 100 Consequences | Median Flaws | Median full price | Median strongest active Bane | Highest observed | Characters at 30+ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous separate purchases | 100 | 40,450 | 21 | 27 | 0 |
| Approved consolidation | 16 | 12,300 | 31 | 43 | 41 |
| Only the weakest eligible repeat | 16 | 12,400 | 18 | 25 | 0 |
| Within three of the weakest | 16 | 12,400 | 20 | 29 | 0 |

Active values include stacking at 55% of the Defeat Threshold. The old system combined non-stackable copies as the strongest plus one per additional active copy. Comparing just the highest listed Flaw would understate the old penalty. The median full price fell about 70% with consolidation. Of 6,400 offered Consequences, 5,265 were repeats. All 1,135 remaining purchases had their weakening eligibility or price checked.

The experimental three-point preference preserved some randomness. For eligible Magnitudes 7, 9 and 15, it would choose between 7 and 9. If 15 were the only eligible choice it would still advance to 16. The preference imposes no hard cap. At 25 forced losses the median strongest active Bane was 15 under the old rule, 15.5 with consolidation and 15 with the preference. The larger difference appears after prolonged losses.

## Interface and persistence

- In the combat test, Clinging Hex went from 6 to 7. Reducing it to 6 cost 50 Wealth and brought the full removal price from 450 to 400. Cancelling the prompt charged nothing.
- In a controlled failed Rest, Frayed Nerves went from 6 to 7 and kept Over 20% Wounded. One Relief removed it, leaving 100 Wealth. The setup supplied a near-defeated character and one credit expressly to test this case.
- In earned town visits, paying 400 to remove Frost Cracks left 320. Free removal of Phantom Pain left 166.
- All four cases ran with keyboard and emulated phone touch in Chromium. Offline reload, Continue and export matched the engine result exactly. Physical phone behavior remains unverified.
- Fresh Journeys use `journey-v19` and `crawl-64-v14`. There is no migration from the previous development version. No player data was accessed or deleted.

The [regression tests](../tests/review53.test.ts) cover repeated outcomes, target identity, treatment, resuming a pending choice and reapplication after removal. A release check swaps two Magnitudes between 5 and 22 across 64 seeds. Every seed must select the same Flaw after the swap.

## Verification

The review engine suite passed 428 of 428 tests before the additional release check. Type checking and the production build passed with Vite's existing bundle size warning. Chromium passed 95 of 96 tests on the main run. The four-Enemy targeting test timed out in the moving patrol encounter and passed unchanged in isolation after the simulation load ended. The report showed all 472 visit records and all five stress checkpoints offline at widths of 360 and 1,180 pixels.
