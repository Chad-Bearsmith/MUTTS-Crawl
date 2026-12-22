# Build Review 46 · Procedural Equipment, Markets and difficulty

**Approved for 0.8.29 with existing Equipment prices.** The review compared the release with the 0.8.28 baseline.

The Market can now sell ordinary Equipment, linked pairs and fixed Independent Skills. The buyer can inspect the entire purchase before paying. The hidden BP calculation includes the personal Skills of regular Independents and excludes all Equipment on every holder. Combat, treasure, trader inventories, price bands, restock timing and encounter thresholds keep their existing rules.

## Purchased Independents

The body gets the Independent-specific [No Improvement]. Every personal Skill gets ordinary [No Improvement]. The body has no [Transferable] Tag. The purchase joins the party with its own Flaws and one signature Skill funded by those Flaws. The player can inspect both under **Fixed Skills & Flaws**.

A fixed Independent cannot acquire another Skill through a Reward, transfer or Shared copy. It receives no Training, Improvement, Upgrade, Tag Reward or Fusion. It can use its Skill in combat. The player can sell the whole Independent back for 25% of its body price, rounded up. Its signature and Flaws leave with it. Starting and earned Independents retain normal progression.

I priced the body once and treated the personal Skill as fully funded by the Independent's own FP. I kept the existing roster of approved appearances. No new art or new Equipment slots were added.

## What can actually appear?

The same 64 starter Builds were each sampled in 16 towns over eight stock cycles. The buyer's starting kit stayed fixed, giving 8,192 shelves per generator. Each row counts distinct sets of ordered purchase parts with the Tag bindings within each part sorted. Names of the purchases themselves, price and BP do not count. Bound variables, ranges, resource names, selected Damage types and attachment references can distinguish two sets. Independent Flaws are excluded from that measure.

| Slot | Original binding sets | New binding sets | Original consecutive repeats | New consecutive repeats |
| --- | ---: | ---: | ---: | ---: |
| Charm | 12 | 144 | 26.3% | 10.7% |
| Tonic | 3 | 13 | 32.9% | 13.9% |
| Tool, including fixed and linked offers | 36 | 676 | 25.9% | 6.0% |

For repeats, compare the seven consecutive pairs within each sequence of eight, or 7,168 comparisons per slot. Group direct Damage types, school-specific boosts, attachment names and numeric Tag parameters. Range IDs and many effect variables still distinguish structures. These figures describe generated combinations. They do not measure how many choices feel different in play.

- **707 Independent offers**, 8.6% of shelves. All 64 starters saw at least one. There were 47 signature names and 341 distinct body and Skill binding sets before counting Flaws.
- **357 linked offers**, 4.4% of shelves. The guard and return Attack form a resource loop. The lance and grip pair a limited Attack with a compatible Passive. Both share one 100 BP tool budget.
- **990 Unweave offers** on the same shelves as before. This existing special roll takes priority. Ordinary Mill Town Attack tools still include Fire.
- **221 Tag definitions reviewed**, 125 seen in the generated offers including their Flaws and nested Tags. The audit separates excluded, body-only, ownership, Flaw, prerequisite and ordinary candidates. Absence in this sample does not establish incompatibility.
- **376 of 376 ordinary starter Skills** recompiled as Equipment in the original Build context. The remaining eight starter purchases were Independent bodies. A portable tool draw uses a narrower pool to avoid stranding a named cost or trigger without its supporting kit.

The [design guide](EQUIPMENT-DESIGN.md) gives the ownership rules, selection weights, tactical examples and compatibility checks.

## Who can afford it?

Each of 128 recorded eight-visit routes supplied a series of inventory, location and Wealth snapshots. The calculation compares alternative shelves for the same visit. Each simulated purchase runs on an isolated branch. A visit counts if at least one unowned item can be bought directly. Selling a weaker copy first is a separate opportunity.

| Recorded route | Visits | Earlier shelf | New shelf | No affordable price | New direct choices |
| --- | ---: | ---: | ---: | ---: | ---: |
| Search for treasure | 512 | 310 | 486 | 26 | 728 |
| Follow the objective | 512 | 249 | 249 | 263 | 266 |

The new rotation opened 176 additional treasure-route visits. No visit lost all of its previously available direct options. On the earlier treasure shelves, counting affordable exchanges as well as direct purchases raised coverage to 388 visits. The new count of 486 already exceeds that by 98.

**The main uncertainty is affordability.** Of 994 directly affordable item choices, two were Independents and six were linked sets. Tools cost 200, 450 or 700 Wealth. These routes trained first and rarely banked enough Wealth for a tool. A player deliberately saving for a companion may have a different experience. The approved release retains existing prices and generation weights.

## Difficulty and persistence

Count the five highest eligible BP investments. Combine Health and Stamina into one candidate. Include each ordinary Independent body and its personal permanent Skills once each. Exclude all ordinary Equipment, attachments, limited Uses, purchased Independent bodies and every Skill on those bodies. Inherited copies never enter the pool.

At the eighth return, 31 of 64 treasure-route Builds moved down one solo budget band. The 100 / 125 / 150 BP distribution changed from 6 / 52 / 6 to 33 / 31 / 0. The direct routes stayed at 47 / 17 / 0. These are eligibility changes for future generation. The results do not establish new win rates. Selling gear no longer lowers the difficulty budget. A specialist can still respond to a party's actual capabilities.

Existing direct saves retain their encounters, current shelf and sold flags. The next dungeon completion refreshes the Market under the new rules. Historical v17 commands replay their original calculation and shop indices. The existing direct-save format remains in use.

## Verification

- All 4,466 funded purchase and sale checks and 457 transfers to regular Independents and back preserved BP Power. All 1,024 historical snapshots loaded and preserved the earlier shelf. All 994 affordable branches bought, reloaded and resold successfully.
- New tonics passed 1,368 limited Recovery cases across the three price bands. A fully recovered party had no legal Recovery roll. Each use removed one dose and updated resale value.
- Of 64 purchased companions facing Basic Foes, 46 used their signature in the opening test and 45 produced a measured effect. Only idle signatures were retried. Twenty-five additional fights brought the count to 63. Kiln Stitcher stayed idle in five fights with Thicket Cook. A separate wounded-defender test verified that Pan Lid opens Stitch the Gap, that the free response heals, and that a fully recovered defender is ineligible. Conditional utility remains matchup-dependent.
- A real Defend and counterattack exercised Undertow production and consumption. A Self-Directed purchase spent its own AP. Tests blocked separate sales, incoming gear, Shared copies, training, grants and Fusion on fixed kits.
- The first suite exposed two empty-history v17 round-trip failures. After correction, all 61 rules test files passed in three runs, 413 cases in total. The additional Stitcher case also passed in the final seven-case Review 46 suite, bringing unique coverage to 414.
- All 91 Playwright cases passed across the first run and three isolated reruns. Two had timed out under load. The phone Market assertion still read the previous outfitter and now checks the actual town shelf. Separate native and emulated phone profiles imported funded saves, inspected, bought, reopened and sold Pearl Adder and Ice Lance. The offline ledger was exercised at widths 390 and 1,200. Type checking, the production build and the cache build passed. These pre-release checks used emulated phones.

See [reproduction instructions](../scripts/review46/README.md) for the stock audit, combat probes, ledger and historical comparison.
