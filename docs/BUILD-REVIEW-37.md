# Build Review 37 · Flaws as flavor

**MUTTS Crawl 0.8.23 · Approved pilot · Enemy iteration 5 and personal iteration 6**

The designer approved this study. The live generator remains unchanged.

A Flaw should tell you something about its bearer. Sometimes that detail gives you an opening. Most fights can pass without anyone exploiting it. At every tier, reserve encounter-defining weaknesses for specific encounters where the designer explicitly wants one.

## 1. How ordinary Flaws should work

**Keep the FP rules. Change the selection criteria.** This replaces Review 36’s recommendation to look for frequent opportunities in ordinary combat. A copper collar conducts electricity whether or not this party can deal Electric Damage. The designer should ask if that weakness makes sense, if it works when encountered, and if the hound can still act like a hound.

### Five generated examples

| Basic Foe | Flaws from one generated Build | What the player might notice |
| --- | --- | --- |
| Chain Hound | Heavy Links (35 FP), Brittle Links (40), Twisted Collar (25) | Heavy links slow Initiative by 6. Cold gains 7. While wounded, the collar hinders the guard by 5, then 1 more per successful Backlash. Six Charges limit growth. Chain Bite stays accurate. |
| Spindle | Iron Spool (30), Cut Thread (35), Dry Silk (35) | The spool costs 5 Initiative. Slashing and Fire each gain 6. If neither appears, the thread never becomes a tactical concern. |
| Kiln | Porous Brick (55), Leaking Pressure (45) | Acid gains 5. While wounded, Boil Over loses 5 from its roll. The Kiln’s ordinary ranged Attack keeps working. |
| Molting | Porous Shell (100) | Incoming Banes gain 7. Once the shell hardens, its own Reduce Bane still helps. A single weakness fits the whole purchase. |
| Leech | Sun Shy (55), Clotted Blood (45) | Radiant gains 5. At half the Defeat Threshold, healing loses 6 Final Degrees. Healing below halfway clears that penalty. |

All five spend exactly 100 FP. The examples use Enemy seeds 2384515111, 107166189, 4134159384, 1795957093 and 1493806839 in table order. See the interactive edition for exact Tags.

### Proposed selection rules

- Start with anatomy, material, habits, temperament or the history of an injury. Choose a detail that fits this archetype. Keep cosmetic models independent.
- Validate a credible source in the world. Never inspect the current player’s Damage types to choose a weakness. An unused Flaw is acceptable. A mechanically impossible one still fails.
- Preserve the essential Attack, opening defense and supporting Skills. Use Hinder Initiative freely where it fits. Do not force a particular number of Flaws.
- Treat small Magnitudes as the normal starting point. This pilot uses 5–8 for Basic Foes. This is a pilot range.

## 2. What changed in combat?

I ran 1,920 matched scenarios across 64 fresh character archetypes, five Basic Foes, three draws and two decision policies. Each row below uses the same Skills and initial dice seeds. The comparison removes the Enemy’s Flaws while leaving its funded Skills intact. That control is deliberately overfunded and exists only for measurement.

| Enemy Flaw selection | Player wins | Winner changed vs no Flaws | Round count changed |
| --- | ---: | ---: | ---: |
| No Flaws, control | 1,070 | — | — |
| One random permanent Damage weakness | 1,113 | 43 (2.2%) | 75 |
| All 100 FP in Hinder Initiative | 1,130 | 160 (8.3%) | 271 |
| Live playtest | 1,118 | 118 (6.1%) | 195 |
| Earlier pilot emphasizing frequent triggers | 1,139 | 139 (7.2%) | 192 |
| **Recommended pilot** | **1,115** | **83 (4.3%)** | **154** |

**A small average shift can hide individual swings.** The proposed Enemy Flaws gave the player 64 wins and cost 19 relative to the control. The outcome changed in 46 of 960 fights under the ordinary policy and 37 of 960 under the attack-first policy. Moving first or changing an AI choice can redirect the fight and the later rolls. This is why a drawback can occasionally help its bearer.

| Foe | Fights | Player wins, live → proposed | Winner changed vs no Flaws |
| --- | ---: | ---: | ---: |
| Chain Hound | 384 | 187 → 185 | 10 |
| Spindle | 384 | 231 → 234 | 15 |
| Kiln | 384 | 220 → 205 | 17 |
| Molting | 384 | 236 → 245 | 23 |
| Leech | 384 | 244 → 246 | 18 |

Kiln became the biggest exception in the comparison with the release. Players won 15 fewer fights with the proposal, a difference of 3.9 percentage points. I would keep an eye on it during wider testing. These samples do not establish a balance problem.

### What I changed during the pilot

The first pass let growth penalize a Skill immediately. A later version passed three-trigger checks but could still drive a Chain Hound guard down to 2 in a ten-trigger stress test. I tried slower growth after wounding. That approach still made weaknesses too central to ordinary encounters.

In the recommended version, only 17 of 640 distinct Enemy Builds sampled in combat grew a penalty. Each required a wound and a successful limited-use Skill. The largest active non-Initiative Flaw observed was 9, down from 35 in the previous version. The ordinary Attack stayed intact. A useful interaction can happen without needing to engineer it in every fight.

## 3. Personal Consequences and treatment

**A defeat can leave a story without setting up another defeat.** Keep the existing 55 FP, no BP refund, no personal starting Flaw, no penalty for Flee and a separate Rest after returning to town. The pilot gives one Consequence per acceptance and preserves the expensive treatment economy.

### Why I changed the scars

The first scar design made a survivor more vulnerable to the type of Damage that defeated them. In 431 repeat fights with scars, that reduced player wins from 229 to 187. A surviving opponent often specializes in precisely that Damage type.

In the revision, a Void injury can leave **Night Terrors** [Amplify Psychic] 10. A piercing injury can leave a **Weathered Scar** [Amplify Cold] 10. The original foe can still win on its own merits. A future encounter may bring the scar into play. All ten Damage types have real sources among the sampled Basic Foes.

| Personal Flaw after defeat | Player wins in 805 controlled retries |
| --- | ---: |
| No new Consequence | 415 (51.6%) |
| Released Rattled selection | 386 (48.0%) |
| First design, scars match the deciding hit | 368 (45.7%) |
| **Revised selection** | **410 (50.9%)** |

The revised selection changed the winner in 11 retries. Against a different randomly drawn Basic Foe, the player won 466 of 805 fights compared with 480 without a new Consequence. The winner changed in 30. These are paired stress tests following simulated losses, with fresh dice and full starting health. The game does not guarantee a rematch.

### What a player can receive

- **431 scars.** A confirmed direct hit from a surviving foe supplied the injury. The player gets a specific, related vulnerability. Personal scars never grow.
- **207 Frayed Nerves.** An incoming Bane gave a reason for [Over 20% Wounded] [Amplify Bane] 7. At or above that threshold, Banes gain 7. Below it, the penalty switches off.
- **167 Jangled Nerves.** [Hinder Initiative] 10 changes starting order. It leaves ordinary Stamina rolls alone. This is also a fallback when a cause cannot be verified.
- **Named setbacks.** Reserve these for a witnessed secondary Skill with a viable alternative. Exclude temporary gear, sole defenses, an only Attack, self-cleansing or immune targets. The automated defeat sample produced none. Controlled tests cover eligibility. This part needs a wider range of developed characters before expansion.

### Treatment should show the combined effect

Two copies of Hinder Tail Fin at 10 combine to 11. Weakening the first costs 50 Wealth and changes its own Magnitude to 9. The combined penalty stays at 11. The remaining full cure price falls from 1,100 to 1,050. Weakening the second costs another 50, takes the combined penalty to 10 and leaves 1,000 to pay. Show all three figures before confirmation. Preserve full removal and rare relief Rewards.

## 4. What passed and what remains

### Generation and combat

- The structural audit sampled 1,280 additional Basic Foes. The compiler and funding checks accepted 5,715 eligible packages across those seeds. Of the selected Builds, 298 had one Flaw, 666 had two and 316 had three.
- The audit checked real recipient names, final Skill renaming, repeatable Damage routes, first-use penalties, gates, event ownership, successful zero-degree events, healing back across thresholds and scene resets. Growing sources were exercised through their Charge limit. The maximum possible increase in this pilot is 6. No invented combat cap is needed.
- Combat covered 640 distinct Enemy seeds and 125 distinct named Flaw lists, including parameter differences. That is a count of generated combinations. Many share mechanics. Five Enemy archetypes are a pilot for the other 59.

### Personal Flaws and existing Journeys

In a separate controlled test, I drew two Consequences for each of 512 fresh Builds with the same Electric injury evidence. The released generator repeated the same affected Bane 158 times. The revised generator preferred an unused, effective option in all 512 cases. Stacking remains legal when fresh options run out. The check also reproduced the [Unerring] Ink Blot case and rejected that target for new setbacks.

Four test Journeys reached defeat through ordinary movement and combat using seeds 1, 8, 15 and 16. I tested the offer, canceling Death, accepting a Consequence, retreat, forfeiture, a 50 Wealth reduction, full removal with a controlled budget, rare relief and Rest. The current save reader replayed released histories. The original accepted 0.8.22 Flaw remained bound to its historical purchase. Save tests for the experimental offers replayed a separate command list over a released checkpoint. They do not constitute a migration or a new supported save version.

**Review scope.** All 99 focused regression tests passed. No playtest, on-device save, UI or production generator was changed. The treatment preview is a study. The comparison does not cover group balance, higher tiers, Independent funding, evolved rosters or special encounters. I recommend extending the gentle defaults to the remaining Basic Foes first. Keep strong, purpose-built weaknesses an explicit encounter choice.

### How to read the evidence

The ordinary policy uses the existing Review 12 decision helper. The second prioritizes an immediately available Attack on the player’s turn. They can choose identical actions. These are paired observations. Repeated seeds and shared decisions limit what they tell us about human win rates. The trials used no Environmental Zones or added equipment. The precise variants, treatment calculations, validation scripts and reproduction instructions are in the study bundle.

Based on [MUTTS Crawl 0.8.23](https://github.com/Chad-Bearsmith/MUTTS-Crawl/tree/588ca6d), its [Skill & Build Design Guide](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/588ca6d/docs/BUILD-DESIGN.md), the [MUTTS rules and designer rulings](https://github.com/Chad-Bearsmith/MUTTS-Companion/tree/20940721ed334145e467c201f1e524a335205665/docs) and the designer’s clarification during Review 37. MUTTS rules and Tag data by Chad Bearsmith. Rules adaptations shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
