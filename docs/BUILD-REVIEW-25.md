# Build Review 25 · Complete Tag availability

[Review 26](BUILD-REVIEW-26.md) adds mandatory pairs to new Journeys in 0.8.15. This page records the single-Tag generator.

**Approved for 0.8.14.** New Journeys use the expanded pool with the existing 64-plan roster and encounters. This review covers additions to existing Skills, including those belonging to Independents. The starting recipes, whole-Skill prizes, shop stock, payout rates and encounter rules are unchanged.

## Decision

New Journeys use `crawl-64-v3`. Each existing Journey retains its original generator. A choice in a saved history refers to an index in a particular menu. Replaying a previous menu with today's choices could give a player a different Skill.

All three [Review 24](BUILD-REVIEW-24.md) targeting modes can appear on compatible existing Skills through all three routes. The player can always decline. The generator offers one additional target or one selected Zone. The separate equipment and new-Skill concepts from that review remain outside this change.

| Optional addition | Improvement | Fusion | Funded Reward | Player decision |
| --- | ---: | ---: | ---: | --- |
| [2 Targets] | 24 | 16 | 21 | Select up to two eligible targets, including across Zones. |
| [Multitarget 1] | 20 | 18 | 31 | Select a subset of occupants of one Zone. |
| [Explosive 1] | 24 | 25 | 30 | Affect all eligible occupants of one Zone, including allies. |
| [1 Free] | 25 | 35 | 44 | Pay no AP for one use per round. |
| [Multiremoval] | 34 | 42 | 53 | Select zero or more conditions for an eligible Remove. |
| [Cooldown 1] | 25 | 18 | 41 | Accept a limit of one use per round. |
| [Unlucky] | 36 | 34 | 65 | Take Disadvantage for a higher Skill Total. |

Counts show confirmed offers from the starting sample. They are not victory drop rates. Funded Restrictions retain the designer-confirmed treatment in SRD 35 *Wealth & Rewards*. The existing grant adds the absolute Tag cost to invested BP and the Restriction reduces the Tag cost normally. For [Unlucky], the 15 BP cost reduction raises the Total by 15 during Improvement or Fusion. A funded Reward also adds 15 invested BP, raising the Total by 30. The Skill rolls with Disadvantage unless offset by Advantage. [Lucky] and [Unlucky] cannot coexist.

## Evidence

The library contains 171 applicable non-Function Skill definitions. Each distinct library ID counts once. The count excludes Flaws, Reward-only properties, Expertise, Fatigue, retired Compel and tabletop-only mechanics. The 0.8.13 policy could consider 56 IDs. The 0.8.14 checks confirmed **167** by drawing and accepting at least one example, including 111 previously excluded additions.

| Category | Definitions | Starting sample | Additional context tests | Held |
| --- | ---: | ---: | ---: | ---: |
| Trigger | 20 | 20 | 0 | 0 |
| Opposition | 2 | 1 | 1 | 0 |
| Effect | 9 | 7 | 0 | 2 |
| Damage | 10 | 10 | 0 | 0 |
| Bane | 25 | 23 | 1 | 1 |
| Boon | 25 | 25 | 0 | 0 |
| Unique | 25 | 23 | 1 | 1 |
| Restriction | 38 | 33 | 5 | 0 |
| Range | 8 | 6 | 2 | 0 |
| Independent | 9 | 4 | 5 | 0 |
| **Total** | **171** | **152** | **15** | **4** |

- **Starting sample.** Four passes over one party from each of the 64 starting plans. [The draw check](../scripts/review25/check.ts) accepted each option on a separate branch. All 1,568 Improvement menus and 1,504 Fusion menus presented three distinct choices. All 3,072 declines retained the gain and original Tags. All 650 required exchanges rejected an unconfirmed choice. There were 6,144 funded previews in 3,072 pairs. Across 15,360 choices, 200 were for Skills owned by Independents.
- **Prepared contexts.** [The context check](../scripts/review25/contexts.ts) supplied compatible purchases and searched seeded menus. Examples include an Independent with Reset and Summon gaining Revive, an Activated Passive gaining an activation cost, and an Explosive Attack with same-Zone reach gaining Self-Destructive. Salt Mark was supplied with a matching condition to test a second source of a named Bane. This does not demonstrate that the current starter or prize recipes create that original pair.
- **Combat.** [The chained test](../scripts/review25/play.ts) gave each party six funded opportunities and one Improvement per eligible purchase. It accepted 384 funded Tags and 392 Upgrades. All 64 solo and 64 paired Basic Foe encounters finished within the decision limit, with 2,041 decisions and 921 chosen Skill uses. These staged encounters test execution. They do not establish how often every binding is used in an ordinary campaign.
- **Replay.** [The focused tests](../tests/review25.test.ts) cover historical saves 23 and 36, both Fusion generators, and a victory at seed 6 with both alternative grants and decline. A Millwright at seed 36 checks all three target patterns on Jam the Gear, including the friendly occupant. Sea Wall on Crest checks Interpose. An Ignore offer cannot lose its sole Restriction through a voluntary exchange.

## How choices work

[Binding generation](../src/rules/earnedBindings.ts) uses the holder's actual purchases and typed condition references. [The selection policy](../src/rules/earned.ts) draws a Tag family and then a binding. A family with dozens of X values gets no extra tickets just for its size. Build links, AP use, range, existing support and cost affect ranking. The third Upgrade slot and alternate Reward give less weight to the current strategy. The existing Innate preference curve and explicit N Free exchange remain.

[Opportunity checks](../src/rules/opportunities.ts) test whether a Reaction gains a recipient or actually loses an opportunity under a Restriction. For example, [Reactive] [Self Only] already requires the user to be targeted. The generator rejects an extra [If Targeted] credit there. Checks also cover Reaction timing, costs, same-holder resources and changes of range. The real purchase commands check structure, BP, ownership and dependencies.

Four definitions remain outside ordinary one-Tag draws.

- [Attack] requires Damage or a Bane. [Bolster] requires a Boon. Each would need two additions to start that role on an existing Skill.
- [Control] and [Versatile] are excluded from playable Crawl by design. The tabletop rules remain available for reference.

Some combinations need narrower controls. Ignore is offered with a single Restriction. The player can choose one Move destination, so group targeting and Move are kept separate. Area targeting modes cannot be stacked. A funded grant never removes an existing Tag. Universal Skills still improve through BP alone. Coverage shows one working acquisition per confirmed ID, not every rank, target, nested variable, encounter or input device.

## Reproduction

Run these commands from the repository root with Node 24. The generated JSON is for review only. The production build uses no generated study data.

```sh
node scripts/review25/check.ts 4 /tmp/review25-draws.json --single
node scripts/review25/contexts.ts /tmp/review25-contexts.json --single
node scripts/review25/play.ts --single
node --test --test-isolation=none tests/review25.test.ts
npm run check
npm test
```
