# Build Review 22 · Variation within archetypes

**Approved and integrated in 0.8.13 for new Journeys.** The existing 64 player plans, 64 standard Enemy plans and eight situational roles keep their places in the draw. The release also includes the separately approved optional groups. Guardian rules, reward tables and higher-tier tuning are unchanged.

## What changes on a roll

The generator first buys the authored plan. A separate seeded draw then picks alternatives that fit the actual purchases. Each eligible active Skill has a one-in-four chance to stay as written before checking affordability. With eligible Passive alternatives, two out of three draws attempt one exchange.

- A guard can save its Reaction for an initially successful hit, remove a Bane or protect a ranged signature against Blind and a pursuer against Immobile. An existing movement chain can gain a guard that also moves. An Independent guarding someone else can gain reach.
- A free riposte can strip a Boon or reach a more distant attacker. The source, recipient and wound conditions remain. A personal failed Stamina rescue can cover an initially missed Attack if the Build has a reactable Attack and no other Stamina trigger to preserve. It cannot cover an Attack that includes the user as a target.
- Recovery and Bolster can reinforce Stamina or movement, remove a Bane or protect cover. Some one-point resource payoffs can spend two for an extra effect. The resource source and the original guard price stay intact.
- Short cooldowns, longer cooldowns and finite reserves of six Charges change when a Skill can be used. The generator leaves Innate and dual limits alone. It never adds Cooldown 1 to an On Stamina response.
- One Passive can trade Boost and Fortune on a secondary roll. The selected category, magnitude, Shared scope and support for the primary Attack stay intact. The generator checks for an existing copy of the proposed benefit first.

The standard Enemy generator considers the base four purchases and the first pair of tier additions. Later tier counters stay in place. The situational generator keeps its original encounter prerequisites, summons and Flaws. Alternatives go through normal Tag pricing and compilation. The raw Skill Total may fall by at most 15 and cannot fall below 40 or the original Total if already lower. An unaffordable option is skipped. The existing independent chance, Innate curve, Health and Stamina split, damage-bearing Actions, six starting purchases and FP budgets are unchanged.

## What the player can feel

**Grave Gardener, seed 10, choice 2.** Bury Seed still feeds Grave Bloom on a successful Acid hit. In this roll Morning Dew trades 10 Skill Total and a second Nectar for Fortune Stamina on top of Recover and Remove Bane. In a controlled resolution, one Nectar failed the declaration, two were consumed, 55 Damage cleared and the next Stamina roll had Fortune.

**Gambit, Enemy seed 104.** The failed-roll rescue follows the user's own missed Attack. It cannot fire on a hit, a self-targeted Attack or someone else's roll. The counterattack still requires the attacker to target Gambit. The original version rescued Stamina.

**Molting, Enemy seed 67, Mythic Boss.** Shed Skin retains its wounded Innate guard and Bane removal. One roll adds protection from Immobile. Hardened Core still activates at its original wound threshold.

## Matched generation checks

| Roster | Paired draws | Full combinations before → after | Active combinations before → after |
| --- | ---: | ---: | ---: |
| Starting players | 49,152 | 3,476 → 30,635 | 1,127 → 16,588 |
| Standard Basic Foes | 49,152 | 266 → 8,545 | 251 → 3,461 |
| Situational Enemies | 1,280 | 28 → 638 | 28 → 510 |

These counts measure observed combinations of Tags. Several combinations can support the same strategy. Counting ignores personal and Skill names, order, Flaws, numeric parameters, Health splits, resource labels and simple changes of damage type. Range, cooldown type, event windows and linked effects count. Active counts also omit Passives. Counts are deduplicated across each sample. Each specialist uses one compatible opponent per eligible tier. Both Puppeteer roles are eligible at two ranks.

The player sample used 16,384 ordinary three-choice drafts. All 49,152 openers could retry after a forced miss for 1 AP. At half threshold and one Zone away, the lowest number of rolls giving at least 10 Degrees was 63 out of 100. This measures the prepared roll before opposition.

All 64 player plans, all 64 standard plans in each of 12 packages and all ten eligible specialist and tier pairs increased in both measures. The other 11 standard packages used 3,072 paired draws apiece. Some packages share BP budgets, so adding the tier counts would overstate variety. Across 133,376 paired draws, the audit checked original and revised purchases, Universal Skills, FP, legal Damage routes and Passive coverage.

## Combat checks

The matched matrix rotated eight rolls of each player and standard Basic Foe plan across all 64 × 64 pairings. Both generators received the same plan, seeds, opponents, Mist schedule and automated decision policy. Players won 2,621 of 4,096 fights under each generator (64.0%). The winner flipped in 850 matchups, with 425 changes in each direction. The longest fight fell from 76 to 37 rounds. Individual matchups still matter.

A second pass held the opposite Build fixed and changed just one side. These four cases had some of the largest swings in the first pass. The numbers are player victories out of 128 fresh paired fights per row.

| Build changed | Previous | Revised |
| --- | ---: | ---: |
| Kite Courier | 62 | 72 |
| Wheelwright | 88 | 91 |
| Opposing Marksman | 79 | 86 |
| Opposing Clay Warden | 109 | 99 |

The first specialist pass used the same compatible test Build for each role and rank, 12 rolls apiece. All 120 pairs finished. Fresh test characters lost all 84 pairs against higher packages. Those fights checked execution only. In the 36 Basic matchups, player wins fell from 15 to 7. Night Heron accounted for five of the eight changes. A second check used 256 fresh eligible starting draws per Basic role and held the player fixed across each pair.

| Opponent | Starting plans sampled | Previous wins | Revised wins |
| --- | ---: | ---: | ---: |
| Night Heron | 61 | 189 | 181 |
| Steam Crab | 61 | 156 | 150 |
| Dissonant Cantor | 9 | 190 | 190 |

The larger check put the Night Heron difference at 3.1 percentage points. Dissonant Cantor requires Support, which narrows its opposing pool. Retain these changes for review without a separate balance adjustment.

These are automated checks of generation, tactical variation and matchups. They do not establish human difficulty, long-run balance, earned high-tier outcomes or group encounter balance.

## Replay and scope

New Journeys use `crawl-64-v2`. Existing `crawl-64-v1` and `bellwater-5` Journeys keep their generator throughout exploration, battles, dungeon creation and overworld replacement. Standalone encounter exports use v13 and can still replay v12 and v11. The Journey storage key stays unchanged. Only new Journeys receive the optional groups and revised generator.

TypeScript, all 297 unit and simulation tests, the production build and 70 browser tests passed. The review page was checked at widths of 360 and 1,110 pixels across 414 examples. Two victory-dependent test fixtures moved to winning draws after the changes. The assertions about defeat, locking recovery and returning to town with earnings are unchanged.

## Reproduce

Run from the project root with Node 24. Each audit prints JSON and fails if any individual plan fails to expand in either measure. The interactive report shows three changed draws for every plan, with the standard examples at Basic Foe and a separate count table for every package.

```sh
out=$(mktemp -d)
node scripts/review22/audit.mjs players > "$out/players.json"
node scripts/review22/audit.mjs 0 > "$out/0.json"
for i in $(seq 1 11); do
  node scripts/review22/audit.mjs "$i" 3072 > "$out/$i.json"
done
node scripts/review22/audit.mjs specialists > "$out/specialists.json"
node scripts/review22/report.mjs "$out" "$out/Review-22.html"
node scripts/review22/duels.mjs > "$out/fights.ndjson"
for role in "Kite Courier" Wheelwright Marksman "Clay Warden"; do
  node scripts/review22/recheck.mjs "$role"
done
for role in "Night Heron" "Dissonant Cantor" "Steam Crab"; do
  node scripts/review22/specialists.mjs "$role"
done
```
