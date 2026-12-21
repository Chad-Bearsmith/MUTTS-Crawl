# Build Review 27 · High-tier mechanical stress

**Offline review of 0.8.15 at `bd5a23d`.** All 1,536 full fights finished. The review found a slow targeting decision in a generated Build and an automatic Reaction limit in a deliberately constructed encounter. The review left the game unchanged. [Review 28](BUILD-REVIEW-28.md) subsequently addressed targeting.

## Recommendations

1. **Prepare flexible Remove selections on demand.** Let the player choose the targets or Zone first and select or skip individual removals afterward. Preserve automatic [Remove X], existing [Multiremoval], delayed targeting and the meaning of every previously saved choice. The proof below covers one affected Skill. Extending it needs tests for those other cases, both sides of combat, and old indexed saves.
2. **Keep the existing [Innate] Reaction rule.** The designer confirmed both branches of Guard. Each eligible Skill gets to react to each distinct event. A single chain-wide restriction would incorrectly suppress legal Reactions. The remaining issue concerns how much automatic work the combat runner can process in one call.
3. **Keep the approved difficulty schedule.** Ask high-tier playtesters whether they can meaningfully defend or act in the opening, and whether long fights have too many prompts. These stress cases do not measure the frequency of such fights in an earned Journey.

## Target selection

The [expanded Coin Diver](../scripts/review27/removal.mjs) drew Pry Loose with [Explosive 1] and [Remove Boon]. Starter seed 4, choice 0, Reward stream 270011, encounter seed 1650807919, four Mythic Foes led by Old Husk. The engine generated 7,038 options for one decision. Pry Loose accounted for 7,035. These are internal choices, independent of how many buttons are visible.

[Target enumeration](../src/encounters/decisions.ts) builds combinations before the player chooses a Zone. Each recipient can keep every Boon or lose one. Three recipients with 14 Boons each give 15 × 15 × 15 = 3,375 choices. Both settings of Include Self led to that count in one Zone. The other Zone added 18 × 15 and 15. The total was 7,035.

The offline alternative prepared four Zone and Include Self combinations. It then enumerated downstream choices **only to verify equivalence**. Every key and preview matched once, with no leftovers or combat mutations. Twelve sampled declarations produced identical next combat states. This comparison used the current preview and declaration engine. It does not implement the live UI, saved index conversion or alternate AI targeting.

Across three Node 24 runs, median time for the full decision was **1.18–1.93 s**. The four initial plans for Pry Loose took **1.30–1.55 ms**. Each measurement dropped a warmup and took the median of five timed calls. The second timing excludes other Skills and subsequent selections. Host load varied. These measurements describe headless decision work only.

A separate [controlled test](../scripts/review27/cost.mjs) put four targets together. With zero through five Boons per target, [Multitarget 1] with flexible removal produced 16, 81, 256, 625, 1,296 and 2,401 options. [Multiremoval] kept 16 initial choices throughout and resolved all 20 selected removals in the largest case.

## Reaction behavior · designer clarification

**The current six activations are correct.** Each use of a Skill is a distinct trigger event. Guard triggers both Echo and Chime. When Echo responds directly to Guard, Chime can answer that Echo. When Chime responds directly to Guard, Echo can answer that Chime. Both branches have their own history.

```text
Guard
├─ Echo
│  └─ Chime
│     └─ Echo
└─ Chime
   └─ Echo
      └─ Chime
```

The [existing rule](../src/rules/events.ts) prevents an ordered trigger pair from repeating along the same [Innate] path. It leaves sibling events independent. This implements the loop safeguard from SRD *Innate Trigger Loops* and the designer's clarification. The [R11 timing test](../tests/timing.test.ts) checks all six activations twice, once per fresh Guard. The [offline check](../scripts/review27/chains.mjs) also checks the parent of each activation. The earlier proposal to share the trigger history across branches is withdrawn.

### Execution limit

In a deliberately constructed encounter, [On Reaction] [Automatic] [Innate] [Recover] Skills can respond to one another. Giving the two-combatant test enough steps to finish, with the same Reaction rules, produced the following counts.

| Responders | Activations | Test commands | Events remaining |
| ---: | ---: | ---: | ---: |
| 1 | 1 | 7 | 0 |
| 2 | 6 | 22 | 0 |
| 3 | 99 | 301 | 0 |
| 4 | 21,004 | 63,016 | 0 |

The earlier count of 407 was an intermediate result at 1,200 test commands. The fourth case is finite. Commands include work such as resolving and closing events.

In the separate four-Enemy setup, each Enemy carries one responder. The [contract runner](../src/encounters/run.ts) stops after 1,000 commands at seed 5. Running the very same four-Enemy setup one command at a time with the existing decision and combat functions returned to **Your Turn** after 65,216 commands, with 21,004 activations and zero events pending. None of the 1,536 generated fights reached this limit. If the limit needs work, preserve every eligible response and the current ordering, rolls and replay. Consider processing long sequences in resumable batches. The designer retained the execution limit.

The [standard Enemy recipes](../src/rules/enemy.ts) and their [variations](../src/rules/archetypes/variation.ts) never assign [Automatic] or [On Reaction]. [Specialist Enemies](../src/encounters/situations.ts) cannot join groups and do not carry this combination. In a separate check, 6,144 standard Enemies across all 64 plans and 12 packages plus 160 specialist Builds produced 32,976 Reaction purchases. All 4,061 [Innate] purchases were [On Attack] Defends. The four-Enemy Echo arrangement cannot arise from those generators. This does not rule out other long interactions involving upgraded player Skills.

## Opening defeats

A defeat here means the player accepted the defeat consequence before the first **Your Turn** prompt. A player may already have deployed, reacted, or made Critical choices. This measure does not imply the player had no input.

| Solo setup | 200 | 225 | 250 | 275 | 300 | Early defeats / 320 | Enemy first / 320 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original Tags and Universal split | 41 | 45 | 43 | 43 | 43 | 215 | 231 |
| [Innate] on Defend | 30 | 31 | 33 | 34 | 33 | 161 | 231 |
| 70% Health | 49 | 54 | 55 | 57 | 54 | 269 | 299 |
| 70% Stamina | 27 | 24 | 23 | 26 | 26 | 126 | 132 |
| 70% Stamina and [Innate] on Defend | 25 | 18 | 20 | 23 | 23 | 109 | 132 |

Each budget column has 64 matched cases. The [control profiles](../scripts/review27/fixtures.mjs) reuse opponents and seeds. The first changed decision can change subsequent rolls. 63 starting plans had a Defend. The [Innate] comparison changed 56, repriced each affected Skill, exchanged [N Free] where necessary and retained other restrictions. The Stamina allocation also changes Initiative and Health. No single effect can be isolated from that reallocation.

- All 215 standard solo opening defeats followed an Enemy winning Initiative. Defend was offered in 202 of them. The other 13 had no Reaction or After Resolution prompt.
- In groups, 565 of 896 standard cases ended in defeat before the first turn. Defend was offered in 527 of those. In the expanded set, the corresponding counts were 107 of 192 and 82.
- **Glass Diver vs Wax Soldier** at seed 284473080 illustrates repeated pressure. Silver Back held the first hit to 9. Subsequent Stand Still hits raised Damage Value to 254 and then to the 486 Defeat Threshold before the first ordinary player turn.

These comparisons use a fixed [automated policy](../scripts/reviewPolicy.mjs) that cannot represent a player's choices about positioning, spending, preparation or how to exploit every earned Skill. The solo sample deliberately selects the highest eligible budget. Player feedback should guide any change to encounter difficulty.

## Coverage and limits

- **1,344 standard fights.** One generated starter from each of 64 archetypes, including eight with Independents. Recompile purchases with the original Tags at the test BP, preserve the Health and Stamina split, and use the first whole BP above 237.5 and 287.5. These scaled fixtures include Independent-held Skills. They do not reconstruct a campaign or its funding history. Each of seven solo and fourteen group rows used all 64 lead Enemy archetypes once. Opponents came from the current standard generator. No specialist substitutions or attrition.
- **192 expanded fights.** Start from the 300 BP [Innate] control. Force four Skill and twelve Tag Reward opportunities per Build, using the [current offers and purchase commands](../scripts/review27/expanded.mjs). The 768 Tag Rewards included 32 mandatory pairs. These Builds had 10–11 non-Universal purchases, 62–88 Tags on those purchases and BP Power Values of 324–367. Fight a Mythic Boss, two Mythic Elites and four Mythic Foes separately.
- **1,792 additional opening checks.** Four controls across seven solo rows. Stop at the first turn prompt or defeat. Count any such final prompt in input prompts, without executing it. For every profile, verify that the 200 BP Heroic Boss and Legendary Foe rows match exactly. Repeat for the 250 BP Legendary Boss and Mythic Foe. The solo table counts each equivalent pair once. Full execution counts include both labels.
- **Combat checks.** The [runner](../scripts/review27/stress.mjs) verified AP, Damage, Thresholds, condition Magnitudes, unique Reaction records on each branch and AP cleanup. No full fight hit the 3,000-command, 40-round or 1,000-automatic-command checks. A passing fight can end in victory or defeat. The raw engine label `survived` means defeat with a Consequence and is exported as `defeat`.
- **Replays and exits.** All [12 selected outliers](../scripts/review27/recheck.mjs) replayed to identical final combat state through the contract runner. Six later fights also passed a separate Flee check with unchanged Wealth, zero AP and an unmodified source fight. An artificial non-damaging fight still allowed Flee at the 100th player turn prompt. These tests do not guarantee that every possible Build makes progress.
- **Arithmetic.** [6,000 rolls](../scripts/review27/limits.mjs) covered all d100 faces, three roll modes and 20 totals through 10,000. Eighteen further boundary cases exercised AP retention, Damage caps, Recovery, opposition, critical effects, Boon Magnitudes, stacking and BP remainders. Training price boundaries and unsafe Initiative overflow also passed.

### Work per fight

The full matrix executed 125,578 commands with 20,956 player selections. Counts include deployment, reactions and other decisions. Confirming displayed results is separate. One Veil Fisher fight against Breakwater, seed 689470616, required 543 selections under this policy, including 192 Reaction or After Resolution prompts. Another reached round label 21, which includes the opening phases.

| Per fight | Median | 95th percentile | 99th percentile | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Executed commands | 40 | 268 | 676 | 2,190 |
| Player selections | 5 | 51 | 129 | 543 |
| Consecutive automated commands | 16 | 27 | 36 | 60 |
| Event depth, including the root | 2 | 4 | 5 | 6 |
| Options in the largest decision | 5 | 38 | 96 | 7,038 |

## Reproduction

Use Node 24 from the repository root. Commands below use scratch files outside the playable bundle. The chain script checks the known failure on 0.8.15. Revisit that expectation if the rule changes. The [report builder](../scripts/review27/report.mjs) checks the matrix, matched inputs, duplicate rows, replay results and preview counts before exporting HTML and CSV. The CSV uses zero-based player, choice and formation indices. Opening-only rows leave the non-End action field blank.

```sh
set -e
d=$(mktemp -d)
for i in 0 1 2; do node scripts/review27/stress.mjs "$i" 3 > "$d/base$i"; done
for v in innate health stamina prepared; do node scripts/review27/stress.mjs 0 1 "$v" > "$d/$v"; done
node scripts/review27/expanded.mjs > "$d/expanded"
node scripts/review27/recheck.mjs > "$d/recheck"
node scripts/review27/limits.mjs
node scripts/review27/chains.mjs --extended
node scripts/review27/cost.mjs
for trial in removal retest extra; do node scripts/review27/removal.mjs > "$d/$trial.log"; done
node scripts/review27/report.mjs "$d"
echo "$d"
npm run check
npm test
```
