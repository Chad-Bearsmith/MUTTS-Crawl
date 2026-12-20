# Build Review 16 · Mandatory guardian balance

**Recommendation for designer review — B.** At the first Heroic Boss band, keep Kiln and Molting available as optional opponents. Draw required Heroic Bosses from the other eight standard Builds. Keep the number of mandatory fights, tier budgets, rewards, AP, Initiative rules, Innate, Hold Fast and player eligibility unchanged. The live game still uses A.

## What changed for the player

In 512 paired dungeon entries, version B turned 15 losses into clears and one clear into a loss. Total clears rose from **187 to 201** (36.5% to 39.3%). Most entries were identical. The gain came from the 57 routes on which the party actually reached a Kiln or Molting Heroic Boss.

| Dungeon routes | Entries | Reached the final fight | A clears | B clears |
|---|---:|---:|---:|---:|
| One required fight | 311 | 311 | 120 | 130 |
| Two required fights | 143 | 90 | 40 | 43 |
| Three required fights | 58 | 56 | 27 | 28 |
| All routes | 512 | 457 | 187 | 201 |
| Of those, final Heroic Boss | 334 | 293 | 77 | 91 |
| Of those, final Build changed | 67 | 57 | 5 | 19 |

Among those 57 encounters, the character could act in 19 under A and 28 under B. Clears against the 35 Kiln assignments went from 5 to 11. Clears against the 22 Molting assignments went from 0 to 8. The Flooded Belfry gained eight clears and the Sunken Kiln gained six. On the one reversal, Glass Diver (seed 36, Flooded Belfry, visit 50, encounter 3203954561) beat Kiln but lost to Breakwater despite moving first in both.

The stairs still matter. Of the 55 entries that ended before the final fight, 53 were on two-fight routes. Only one of the 457 parties that arrived at the final fight carried Damage on the character. This points to losing the stair encounter itself as the next question. Compare stair budgets separately with identical final guardians. Route lengths here were generated naturally and are not matched to one another.

## Is the difference coming from Initiative?

Partly. Across 1,536 generated dungeons, 1,032 final slots drew Heroic Bosses. B changed 198 of those slots. The other 834 Heroic Bosses and all 504 Heroic Elites stayed the same. We also left all 1,650 optional Heroic Boss slots intact, including 321 Kiln or Molting draws. Testing all 1,032 Heroic Bosses directly from Rest removes the effect of earlier stairs.

| Rested fights | Pairs | Mean opening damage, A → B | Could act, A → B | Won, A → B |
|---|---:|---:|---:|---:|
| All Heroic Boss assignments | 1,032 | 110.1 → 101.0 | 556 → 603 | 254 → 292 |
| Changed assignments only | 198 | 156.7 → 109.1 | 62 → 109 | 14 → 52 |
| Originally Kiln | 108 | 155.0 → 114.2 | 36 → 59 | 9 → 29 |
| Originally Molting | 90 | 158.8 → 103.1 | 26 → 50 | 5 → 23 |
| Boss first in both, changed only | 110 | 208.3 → 186.4 | 8 → 26 | 3 → 12 |
| Player first in both, changed only | 39 | 0 → 0 | 39 → 39 | 7 → 22 |

Among the 198 changes, the Boss led 153 times in A and 116 in B. The first move switched to the player 43 times and to the Boss six times. Of the 47 additional opportunities to act, 18 came in fights where the Boss still led both times. **Even under B, 84 of those 110 fights ended without an ordinary player action.** The overall improvement leaves a substantial risk of losing before acting. The policy used every opening opportunity in this sample.

Version B changed 41 rested losses into wins and three wins into losses. It increased wins for 11 characters, held four level and decreased one. Both halves of the visit sequence improved (8 to 29 wins on 98 changed fights, then 6 to 23 on 100). Dropping each character in turn left the overall Heroic Boss win gain between 3.29 and 4.03 percentage points. These checks reuse the same sample.

## Which replacement matters?

Each row below faces the same 198 rested parties and encounter seeds. This second comparison includes one draw of each alternative per changed assignment, regardless of which one B actually selected. Do not choose a favorable matchup after rolling it.

| Enemy Build | Boss first | Mean opening damage | Could act | Won |
|---|---:|---:|---:|---:|
| Original Kiln or Molting | 153 | 156.7 | 62 | 14 |
| Breakwater | 42 | 38.1 | 169 | 23 |
| Spindle | 142 | 130.7 | 87 | 29 |
| Tollkeeper | 148 | 132.9 | 90 | 71 |
| Leech | 109 | 99.4 | 116 | 108 |
| Harrier | 47 | 41.6 | 168 | 39 |
| Ambusher | 114 | 98.8 | 118 | 92 |
| Marksman | 167 | 169.1 | 51 | 47 |
| Gambit | 142 | 125.4 | 90 | 63 |

**Breakwater** gave the player a choice 169 times and still won 175 of the fights as the Boss. **Marksman** was the only replacement that reduced opportunities to act. Its 47 player victories mask 147 fights without an ordinary action. The current pool also showed this risk on its original Marksman draws, with 34 opportunities in 114 fights. Keep Marksman under review before considering any further exclusion.

Giving the eight alternatives equal weight produced 889 opportunities (56.1%) and 472 wins (29.8%) in 1,584 replacement trials. The seeded B selection produced 55.1% and 26.3% respectively. Both improve on A’s 31.3% and 7.1% for the affected slots. The eight plans deliver markedly different experiences. Keep the seeded variety.

## Scope and checks

A separate generation audit used 1,024 layouts at each of nine power bands. The selector changed only mandatory Heroic Bosses with the two specified Builds. It left all optional slots and every other tier untouched.

| Power band | Final Heroic Bosses | Changed finals | Stair Heroic Bosses | Changed stairs |
|---|---:|---:|---:|---:|
| 100–175 | 0 | 0 | 0 | 0 |
| 200 | 655 | 121 | 0 | 0 |
| 225 | 369 | 74 | 137 | 28 |
| 250 | 0 | 0 | 52 | 10 |
| 275 | 0 | 0 | 60 | 14 |
| 300 | 0 | 0 | 0 | 0 |

Only the 200 band has combat results here. At 225–275, confirm actual combat before extending the recommendation to later parties and stairs. A future implementation should determine the replacement at generation, reproduce it through save and resume and leave existing opponents stable. No assignment change has been integrated.

The 2,616 rested simulations consist of 1,032 originals and 1,584 substitutions. All 350 reached Heroic Boss branches in the route test agreed with the standalone observer on decision indexes, first side and victory. Repeating the Town Crier pilot reproduced all eight assignments and eight route outcomes exactly. The Review 13 observer also checked 64 rested fights for turn order, round and outcome, plus direct opening damage and response when the Boss led. The TypeScript check and 47 targeted regression tests passed.

## How the comparison works

The reference is MUTTS Crawl 0.8.11, commit `af9ef98`. This study uses the existing Journey, generator, combat engine and automated player. It changes no production code. Kiln and Molting are Enemy Builds. The location called Sunken Kiln has both kinds of guardian, just like the Flooded Belfry.

1. Play the 20 [Review 15](BUILD-REVIEW-15.md) starts on the Exchange route, covering 19 starting plans. Train the main Defend and Attack first. Prefer Stamina on simultaneous Universal marks and take an Innate exchange if the resulting Total is at least 60. This is one player strategy. The study never requires Innate, equipment or a minimum guard count to enter a dungeon.
2. Stop after the first rested return at 200 or after 72 attempts. The 20 Journeys took 1,034 attempts and 681 clears. Replay all 114,946 saved commands. Check byte-identical exports, progression and the complete qualifying parties. Reed Piper, Beacon Keeper, Orchard Keeper and Dusk Hunter stayed below 200. Keep them in the growth record and exclude them from the Boss trial.
3. For each of the 16 qualifying characters, take 48 consecutive visits at each of the two original entrances. Use the real entry commands, then the entrance exit before the next draw. Fork each fight from the same earned party. These visits measure the assignments available at that point in progression. They do not carry the results of one trial into the next.
4. Keep A exactly as generated. For B, only a mandatory Heroic Boss with a standard Kiln or Molting Build qualifies. Use a separate deterministic stream derived from the spawn seed and `review16/mandatory`. Select the first construction seed yielding any of the eight eligible standard plans. Generate that complete Enemy normally, with its own purchases, Health, Stamina and Flaws. Keep the map, guardian count, tiers, encounter seed, Initiative dice stream, environment and player policy fixed. A different Build can change Initiative modifiers, deployment and subsequent dice consumption. Unchanged draws share the same outcome. No selector inspects a result.
5. Fight every Heroic Boss directly with the rested party. For every changed draw also test the first construction seed of each of the eight replacement plans from that stream. The first of those eight is the original B result. Never count it twice. Equal weighting tests sensitivity to replacement luck.
6. Separately play the first 16 visits at each entrance through the Journey commands. Skip optional fights and chests, use the key and wheel, decline optional Rewards and use up to one Downtime Scene per stair victory if damaged. Branch from the identical state at the final guardian. Count a clear only after the party reaches Training in town. Every loss on a staircase remains a loss for both versions. The final fights overlap with the rested sample.

The player gets an **opportunity** when the first ordinary turn offers something besides End Turn, including movement or using an Independent. Record the command actually used separately. Reactions and deployment are excluded. Opening damage sums positive increases to the character’s Damage Value in the leading Boss’s opening turn, including indirect damage. Player-first fights contribute zero. This measure reflects both who leads and how hard the opening hits. The separate Boss-first comparison holds the leading side fixed.

These are repeated branches from selected automated characters. Some seeds were selected in earlier reviews for good progression. Multiple visits, shared histories and the eight alternatives per draw are correlated. These counts describe the tested policy and earned parties. They cannot establish human win rates, long-term growth or the effect of this change at later power bands.

## Reproduction

From the project root use Node 24 and Python 3. Start with a new output directory for each revision. The first four scripts accept a zero-based worker index and stride after their listed arguments. Complete each stage before starting the next.

```sh
out=$(mktemp -d)
node scripts/review15-earn.mjs "$out" take
node scripts/review16-checkpoints.mjs "$out" take
node scripts/review16.mjs "$out" 48
node scripts/review16-routes.mjs "$out" 16
node scripts/review16-audit.mjs "$out"
node scripts/review16-crosscheck.mjs "$out"
python3 scripts/review16-results.py "$out" "$out/report"
```

The report exports five CSVs. Join assignments, rested fights and routes by `seed`, `index` and `k`. Entrance 2 is the Flooded Belfry, 3 is the Sunken Kiln, and `k` starts at zero. The encounter seed is `draw`. In rested.csv, `order=0` is A. For changed draws, `order=1` is B and orders 1–8 are the full set of replacement trials. `damage` includes all opening increases, while `pressure` includes only the Boss’s resolved direct Attacks against the owner. `legal` and `acted` distinguish the opening choice from the policy’s action. `ever` includes later turns. Route audit fields are empty when a Heroic Boss was never reached. journeys.csv includes all 20 growth endpoints. scope.csv records generation checks only.
