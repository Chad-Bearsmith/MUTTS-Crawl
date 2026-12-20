# Build Review 16.5 · Procedural archetype expansion

**Offline proposal for designer review.** The trial expands the starting pool from 19 to 64 archetypes and the standard Enemy pool from 10 to 64. Keep the full pool eligible for mandatory fights during testing (A). Hold live integration until the broader difficulty increase and save compatibility have been addressed.

The extra archetypes solve much of the repetition. They also make mandatory combat harder for the same earned characters. Reserving Kiln and Molting for optional encounters (B) recovers three rested wins and no route clears in the expanded sample. The earlier recommendation for B in [Review 16](BUILD-REVIEW-16.md) applied to the ten-plan pool.

## What the player would notice

| Same inputs | Current pool | Expanded pool |
|---|---:|---:|
| Distinct sets of three in 2,048 drafts | 383 | 1,728 |
| Appearances of most frequent trio | 17 | 5 |
| Adjacent drafts sharing at least one archetype, out of 2,047 | 945 | 335 |
| Consecutive visits with the same final archetype, out of 1,504 | 159 | 24 |
| Mandatory Kiln or Molting among 1,032 Heroic Boss draws | 198 | 30 |

The first three rows compare the same ordered seed list, ignoring the order of the three cards. The last two follow the same 16 earned parties through 48 visits at each of two entrances. Consecutive finals include Heroic Elites. All 64 Enemy plans appeared as Heroic Bosses.

The proposed generator keeps the original 19 player and ten standard Enemy recipes. It adds 40 solo and five partnered player plans, plus 54 standard Enemy plans. Situational opponents remain separate. These names identify combat strategies for the designer. They do not require new species, classes, artwork, player records or visible Enemy information.

### Examples to inspect in the catalogue

| Archetype | Decision that ties the Skills together |
|---|---|
| Rain Runner | Cross Rapids can close distance and trigger a free Water Hammer at short range. Flash Flood exposes the target to the same Damage type. Moving into danger earns a second attack window. |
| Plague Mask | Bitter Drop interferes with recovery and can strip a Boon. A successful roll can heal the user. A miss can clear a Bane and boost Stamina. |
| Ash Weaver | A hit leaves a delayed threat. A failed shot stores Ash for movement and concealment. |
| Reef Keeper | Crest can defend and move its owner for free within one Zone. The owner retains a guard and a cure when separated. |
| Rust Beetle | Scour Brass weakens Boon protection and can strip a Boon. A successful roll lets the beetle shed a Bane and reinforce defense. |
| Coal Viper | Its own shot costs life, enabling an evasive guard. A harder counter becomes available late, within two Zones. |

The draft still chooses three contrasting packages, with a random anchor and at most one Independent. Independents appeared in 257 of 2,048 drafts, distributed 93, 84 and 80 across the three positions. Sampling is deliberately uneven. Solo appearances ranged from 44 for Plague Mask to 239 for Briar Knight. An archetype is a recipe. The seed varies its purchases within the recipe, including reach, linked Damage type and guard availability.

## Fresh characters against Basic Foes

| Test | Player victories | Rate | Longest fight |
|---|---:|---:|---:|
| Every pairing, one Build per plan | 2,615 / 4,096 | 63.8% | 63 rounds |
| New construction seeds and 16 encounters per plan | 667 / 1,024 | 65.1% | 39 rounds |

The first test includes 1,808 wins in 2,880 fights for the 45 proposed starters and 807 in 1,216 for the existing 19. The eight partner plans together won 277 of 512. All **178** Action and Reaction purchases in the new player examples and **156** in the new Basic Foe examples were actually used in at least one fight. This checks for inaccessible windows. It cannot establish how valuable every use was.

Variation remains substantial. Undertow finished 60/64 and 14/16. Pilgrim Ox finished 18/64 and 6/16. Drum Major finished 20/64 and 3/16. As opponents, Coal Viper allowed 23/64 and 2/16 player wins, while Sand Dollar allowed 60/64 and 15/16. Review the AP and range choices in these matchups before changing individual Skills. The policy moves toward targets and takes free preparation, but does not search future turns.

Both sets used one opponent at a time and the normal legal command interface. Half the matchups per side used Mist in Zone III. The first set took the earliest construction of each plan starting at seed zero. The second began at 10,000 and rotated opponents independently of first-set performance. The two sets contain 5,120 fights, with ten exceeding 20 rounds. The longest was Veil Fisher against Herb Snatcher. Flee remains available in the game. No fight needed it for these final samples.

## Mandatory guardian comparison

A keeps every draw. B replaces only required Kiln and Molting Heroic Bosses with the first eligible seeded alternative. Only A with ten plans describes the live generator.

| Standard Enemy pool | Allowed an opening action | Rested player wins | Reached final | Dungeon clears |
|---|---:|---:|---:|---:|
| 10 · A | 556 / 1,032 | 254 (24.6%) | 457 / 512 | 187 (36.5%) |
| 10 · B | 603 / 1,032 | 292 (28.3%) | 457 / 512 | 201 (39.3%) |
| 64 · A | 548 / 1,032 | 189 (18.3%) | 445 / 512 | 161 (31.4%) |
| 64 · B | 553 / 1,032 | 192 (18.6%) | 445 / 512 | 161 (31.4%) |

**The decline extends beyond Initiative.** Moving from ten to 64 plans under A, the player led more often (414 to 430) but won fewer of those fights (185 to 151). When the Boss led, player wins went from 69 to 38. Mean opening Damage across all rested fights, including zeros when the player led, went from 110.1 to 109.0. In the expanded pool 484 fights ended before an ordinary player action. All 548 opportunities were taken. The sample cannot isolate how much of this came from defensive uptime, follow-ups, support or the automated policy.

**The rare draws remain dangerous.** The expanded set contained 16 Kiln and 14 Molting draws. Under A, the player could act nine times and won none. B allowed 14 actions and three victories. Trying all 62 alternatives against the same 30 parties and encounter seeds produced 253 wins in 1,860 fights. Those include B once per draw and are correlated. Assignment never reads an outcome. Only eight of 512 routes drew either original plan, six reached the fight, and all six lost under both versions. This small subset cannot establish equivalence.

| Required fights | Routes | Reached final, 10 → 64 | Cleared under A, 10 → 64 |
|---|---:|---:|---:|
| One | 311 | 311 → 311 | 120 → 109 |
| Two | 143 | 90 → 81 | 40 → 33 |
| Three | 58 | 56 → 53 | 27 → 19 |

Across pools, 82 prior clears became losses and 56 prior losses became clears. Of the 67 expanded routes that ended early, 62 were two-fight routes. Since the one-fight group also lost 11 clears, a stairs-only change cannot address the entire difference.

**What was held fixed.** Review 16 supplied 20 earned endpoints. The same 16 reached the first 200 BP power band. They kept exactly their original purchases and party state. All 1,536 dungeon visits matched on entrance, visit, encounter seed, tier, depth, required count, stair tiers, moon and goal. The 504 Heroic Elite finals contribute to routes when sampled and are excluded from the 1,032 rested Boss trials. The 512 routes use the first 16 visits at each entrance, include stairs, allow camp after a stair victory and count a clear only on reaching Training. The rested and route tests overlap. Across pools all standard opponents can change, including stairs. Within each pool the A/B branch holds the stair result fixed.

The expanded guardians were tested against the earlier earned parties to isolate Enemy generation. The new starters have only been tested fresh and in short Journeys. Neither those results nor the repeated visits estimate human win rates or later progression.

## Production checks and issues found

- The compiler evaluated 6,144 draft choices and 1,024 Enemy seeds at each of 12 tiers. Every tier covered all 64 standard plans. Funding, distinct choices, repeatable Damage and typed support passed. These are construction checks at the higher tiers.
- The 6,144 starters yielded 2,508 distinct sets of ordered Skill bindings. The 1,024 Basic Foes yielded 358. Names, universal allocations and Flaws do not contribute to these counts. For the 64 examples on each side, even removing range, Damage IDs, parameters, names and purchase order still leaves 64 different Tag structures per side. A different structure alone cannot establish a different experience.
- Six starters fell below the project's opening reliability threshold in the first pass. Concentrating typed support and funding Mirror Monk's strike with Draining repaired the shortfall. After corrections each distinct sampled starter reached at least 10 DoS on 63 or more of the 100 dice against the bare adjacent test target at half Damage, with the partner absent. Each retained a legal one-AP retry after the forced miss. Actual defenses and Banes matter.
- The trial corrected mismatched Boons on Rain Runner, Wake Sentinel and Smelter Imp, redirected duplicated passive benefits, and found the actual Damage Tag during higher-tier expansion when a mixed Attack placed another effect before it.
- Plague Mask and Ink Flood exceeded 110 rounds in an early test. Changing the second heal to a cleanse and Stamina response resolved the same seed in four rounds.
- An early Rust Beetle caused a stack overflow when Multiremoval enumerated every subset of a heavily upgraded target's Boons. The revised new base recipes avoid it. The general enumeration risk in `src/encounters/decisions.ts` remains, including on existing higher-tier purchases. Track this separately. Preserve the right to select no conditions.
- All 64 draft examples restored successfully under an isolated replay identifier. Eight new starters including two partners played 32 dungeon visits through 4,045 commands and reached 23 clears. All eight end states restored. The scope audit covered 9,216 layouts across nine power bands. A second observer rechecked 40 rested outcomes. Reached Heroic Boss route branches were checked against separate combat command traces.
- No production files, saves, rules, artwork or live deployment changed. Original seed zero offers Briar Knight, Borrowed Hours and Orchard Keeper. The expanded trial offers Glass Diver, Salt Skater and Rook Keeper. Before integration, preserve the original generator for prior saves or implement and validate a migration. The trial deliberately rejects live replay identifiers.

## Recommended decision

Keep the 64/64 pool as the candidate for balance work, with no special exclusions. Test first-band guardian pressure with the final guardian held fixed while changing the staircase, then hold the staircase fixed to test final-fight defense and follow-ups. Include newly earned characters before making a release decision. Resolve the Multiremoval performance issue and verify old saves separately.

## Reproduction

Use Node 24, Python 3 and the project's dependencies at `af9ef98` with the Review 16 and 16.5 scripts. Run from the repository root. The trial lives outside the checkout. Start with fresh output directories so skipped seed files cannot come from an earlier run.

```sh
base=$(pwd)
work=$(mktemp -d)
old="$work/baseline"
out="$work/results"
mkdir -p "$old" "$out/final"
node scripts/review165/variety.mjs
node scripts/review15-earn.mjs "$old" take
node scripts/review16-checkpoints.mjs "$old" take
node scripts/review16.mjs "$old" 48
node scripts/review16-routes.mjs "$old" 16
cp "$old"/*-take.replay.gz "$old"/*-take-200.bin.gz "$out/final/"
node scripts/review165/stage.mjs "$work/engine"
cd "$work/engine"
node_modules/.bin/tsc --noEmit
node --test --test-isolation=none tests/drafts.test.ts
node scripts/review165/variety.mjs
node scripts/review165/audit.mjs "$out/audit.json"
node scripts/review165/fresh.mjs "$out/post"
node scripts/review165/second.mjs "$out/second"
node scripts/review165/play.mjs "$out/play.json"
node scripts/review16.mjs "$out/final" 48
node scripts/review16-routes.mjs "$out/final" 16
node scripts/review16-audit.mjs "$out/final"
node scripts/review16-crosscheck.mjs "$out/final"
cd "$base"
python3 scripts/review165/report.py "$out" "$old" "$work/export"
```

The review archive includes frozen synthetic checkpoints and results. To rebuild just the report from its extracted root, run `python3 scripts/review165/report.py results baseline export`. In rested.csv filter by pool and use order zero for A, order one for B on a changed assignment and otherwise order zero. Orders one through 62 are the expanded sensitivity set. Join using seed, index and k. In post.csv and second.csv, won means a player victory, slot starts at zero and the two use lists contain distinct named Skills issued during that fight. The roster and numeric example values are in results/study.json.
