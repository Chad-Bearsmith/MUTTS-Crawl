# Build Review 55 · Enemy Build Generation & Archetype Progression

**Approved for 0.8.33** · Reviewed against MUTTS Crawl 0.8.32 · baseline 93b32d4

New Journeys use the approved generator. The comparisons below retain the review labels. Live refers to the 0.8.32 baseline throughout.

## Recommendation

Adopt the archetype progression after design review. Keep the approved BP thresholds, Flaw rules and guardian selection unchanged. Run a separate review of the first Enemy turn at 200 BP before changing difficulty. The average jump in Enemy Initiative from 175 to 200 BP fell from 54.6 to 14.1 points. An earned character who lost Initiative still won only 1 of 114 fights at 200 BP.

Open **MUTTS-Build-Review-55.html** in a browser to inspect all 64 archetypes across all 12 tiers. Start with Kiln and Molting at Heroic Boss. Compare the same seed with live, step down a budget or compare rolls. The viewer includes four audit rolls and one matched example per family. It is a designer tool. Enemy sheets remain hidden in the game.

## What changes

Every standard Enemy keeps its signature, its characteristic trick, and support for its chosen damage type. Health and Stamina still use the same budget split. **A repeatable Attack and a matching passive damage Boost remain common to every family.** Those two choices are the shared reliability rule I kept. The generator does not yet support an entire family built around damage without an Attack.

- Each archetype has a preferred way to survive and four related tactical themes. A seed chooses protection, timing, supporting rolls and the order of compatible purchases. Grants can support a guard, recovery, movement, removal, Bolster, Support or opposition. A needed guard stays with an On Defend payoff.
- Some rolls combine protection and precision in one Passive. That leaves space for a different fourth Skill. A second Attack must offer a counter window or a restricted close-range payoff. It uses the same damage type. A second damage option alone is insufficient.
- Growth can build on a mark, successful block, failed roll, removal, earned Boon, movement or wounds. The generator checks the supplier before buying a dependent technique. It skips repeated purchases and duplicate unconditional passive benefits in the growth pool. Paid limits, useful range and state gates can change between ranks. A higher rank can replace a technique that has lost its purpose.
- No fixed promotion list. Press the Breach, Steady Hand and the other compulsory promotion purchases are absent. No named non-Universal Skill appeared on every Enemy at any audited tier. Shared mechanics remain visible in the table below.
- Combat rules, AI, prices, standard package budgets, special encounter recipes and assets are unchanged. The v14 generator continues to handle 0.8.32 saves. The candidate uses the existing Flaw generator with its new purchases, so an individual Flaw roll can reflect a different kit.

### Three examples from the matchup seed

| Enemy | What the player can observe | A response worth testing |
| --- | --- | --- |
| Kiln | Hoarfrost reaches three Zones. Boil Over adds Amplify Cold up close. Below full health, Flare can Defend. A successful block can lead to Furnace Rampart. | Stay two Zones away to deny Boil Over. Compare the first hit with later hits while Flare is cooling down. |
| Molting | Shed Skin needs a wound. Scale New Skin can remove a Bane and grant Regenerate after damage. Reforge turns successful removal into Fire support. | Compare a strong first hit with several small hits. Check whether an extra Bane gives the Enemy a useful removal opportunity. |
| Leech | Feed needs both a wound and a successful hit. Recovery can trigger Sap for Stamina and Pulse Salvage for Action support. | Save a Defend for the hit that would start the recovery sequence. |

These are examples of one generated role at 200 BP. Other rolls can choose different branches. In the matched Health-first fight, Kiln used Boil Over before Hoarfrost. Molting used Scale New Skin, Reforge and Shed Skin in the same encounter.

## What the generator produced

Each column is the number of builds containing that feature out of 256, with equal representation of all 64 archetypes. The arrow runs from live to candidate. A Boss and the following Foe share a budget, giving nine distinct budget steps across twelve named packages.

| Skill BP | Tier | Defend | Boost Initiative | Boost Stamina | Two or more Attacks | Remove Bane |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 100 | Basic Foe | 252 → 97 | 30 → 24 | 74 → 55 | 48 → 54 | 145 → 105 |
| 125 | Basic Elite | 252 → 112 | 30 → 24 | 163 → 64 | 48 → 81 | 180 → 120 |
| 150 | Basic Boss / Heroic Foe | 252 → 123 | 30 → 28 | 163 → 76 | 48 → 118 | 181 → 125 |
| 175 | Heroic Elite | 252 → 136 | 30 → 34 | 163 → 87 | 48 → 137 | 185 → 130 |
| 200 | Heroic Boss / Legendary Foe | 252 → 147 | 203 → 36 | 256 → 98 | 256 → 158 | 198 → 132 |
| 225 | Legendary Elite | 252 → 159 | 203 → 37 | 256 → 106 | 256 → 174 | 256 → 134 |
| 250 | Legendary Boss / Mythic Foe | 252 → 180 | 203 → 39 | 256 → 110 | 256 → 186 | 256 → 134 |
| 275 | Mythic Elite | 252 → 193 | 203 → 41 | 256 → 118 | 256 → 198 | 256 → 135 |
| 300 | Mythic Boss | 252 → 200 | 203 → 42 | 256 → 128 | 256 → 214 | 256 → 135 |

At 200 BP, 98 candidates had one Attack, 133 paired their main Attack with a Reaction Attack, and 25 had two Action Attacks. At 300 BP the split was 42, 177 and 37. Multiple Attacks remain common at high ranks. The timing and tactical purpose of those counters are worth particular designer attention.

The 256 Basic Foes yielded 252 distinct ordinary Skill Tag sets and 241 after also ignoring the main element, numeric levels and reach. Each higher budget yielded 256 distinct sets in this sample under both comparisons. These counts measure differences on the sheet. Many builds can still play similarly in a short fight.

## Matched combat

960 matched solo comparisons use identical player snapshots, Enemy seeds and decision policies. The game runs its ordinary Enemy AI. Dice can diverge after different decisions. Wins are player wins. A regular turn means reaching Your Turn. Reactions can occur beforehand. Capped fights remain in the denominator and count separately from resolved losses.

| BP | Fights per version | Mean Enemy Initiative total | Regular turn | Wins | Capped |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 256 | 48.4 → 45.8 | 250 → 252 | 163 → 172 | 4 → 3 |
| 125 | 64 | 59.4 → 57.7 | 64 → 64 | 30 → 41 | 12 → 7 |
| 150 | 64 | 71.4 → 70.1 | 61 → 64 | 42 → 45 | 4 → 2 |
| 175 | 192 | 85.7 → 84.5 | 147 → 170 | 22 → 42 | 1 → 1 |
| 200 | 320 | 140.2 → 98.6 | 127 → 247 | 25 → 51 | 0 → 0 |
| 225 | 64 | 158.7 → 111.1 | 51 → 63 | 14 → 39 | 0 → 0 |

The 100 BP test rotated 64 fresh starts against 64 Enemies in four pairings per Enemy. The outcome changed between a player win and a loss or cap in 47 pairings. At 125 and 150 BP I used the Health-first Coin Diver at visits 8 and 24. At 175 BP I used three earned snapshots. The 225 BP test used only the visit 130 Stamina-first Coin Diver. Each band tests the roster under controlled conditions. The rows do not trace one character's progression.

### Heroic Boss, 64 fights per character

| Earned character | Regular turn | Wins | Enemy first in candidate |
| --- | ---: | ---: | ---: |
| Health-first Coin Diver | 11 → 38 | 0 → 3 | 39 |
| Split Coin Diver | 34 → 57 | 4 → 5 | 9 |
| Stamina-first Coin Diver | 50 → 62 | 19 → 40 | 2 |
| Bell Jumper | 16 → 44 | 1 → 0 | 37 |
| Reed Piper | 16 → 46 | 1 → 3 | 27 |

The three Coin Diver snapshots come from different journeys after the same start. Bell Jumper and Reed Piper use their earned overworld detour snapshots. Overall, the player won 50 of 206 when going first and 1 of 114 when going second. The live comparison was 25 of 97 and 0 of 223. Lost Initiative remains associated with defeat. Player progression and opponent strength affect both outcomes.

**Observed variety.** Across those five matchups per Enemy, all 64 Heroic Bosses used a Skill beyond the first four slots at least once. The AI selected 399 of 548 distinct active Skill slots available across those builds. At 100 BP it used 167 of 168 across four matchups each. At 225 BP it used 257 of 641 with one matchup each. A missing selection can reflect short fights or unavailable triggers. The audit cannot establish that every optional Skill is strategically useful.

**Stress runs.** The visit 100 Stamina-first snapshot was deliberately placed above its own band for 16 tests each at 250, 275 and 300 BP. It won 8, 8 and 4. These runs cover execution only. Twenty group tests used one example of each ordinary formation across all ranks. Three hit the shorter 50-decision stop. The solo tests used 80 decisions, stopping when Flee became available. Reaching a stop does not establish an infinite loop.

## Iterations and checks

- The first growth pool gave nearly every Mythic Boss Hidden and Remove Bane. I tied those effects to relevant families and added distinct defensive and positional options. In the final 4,096-build Mythic Boss check, 1,903 had Hidden and 2,240 had Remove Bane.
- Redirected Boons when their Defend or rolled Move disappeared. Reserved an extra Zone of reach on certain expensive 100 BP signatures until they could afford it. The Basic Foe sample ranged from 57% to 90% for at least ten initial Degrees at distance one, with a median of 74%. This measure includes current modifiers and excludes opposition.
- Ordinary steps have no roll to Oppose. Tripwire can now catch the mover after a step. Smoke Ring can cover its owner via Target Self. Irritant can counter a successful Remove Bane. The movement tests exercise both a rolled Move event and the engine's ordinary step frame.
- 6,144 generated builds passed construction checks across all twelve packages. The four-roll detailed subset covered 3,072 builds, 61,440 range and wound cases, 3,559 Action and 21,759 Reaction declaration checks, plus 2,711 step checks. The separate 4,096 Mythic Boss stress sample overlaps the main seed set. All 768 disrupted signatures could still be declared at one AP after stripping Boons and spending secondary resources. Zero AP blocked all 768.
- A 192-sample local timing check per band measured median generation at 0.60 ms for Basic Foes, 1.33 ms for Heroic Bosses and 2.20 ms for Mythic Bosses. Live medians were 0.46, 0.67 and 1.01 ms respectively. These are Node timings on the review machine.
- 431 regression tests passed. The two candidate tests and TypeScript check passed again after the final movement changes. The production build passed. Four Chromium checks imported direct battle snapshots, resumed offline, deployed and opened the Battle Log on desktop and emulated phone touch. The viewer passed all 768 plan and tier combinations. Physical phone timing and a new end-to-end Journey are outside this sample.

## Follow-up

Approve the standard Enemy generator separately from difficulty changes. For the next review, replay the same 200 BP openings with initiative order controlled, compare the first Enemy turn's AP, incoming damage and legal defensive choices, and check the long 125 BP exchanges. Retain character weaknesses and existing thresholds while testing.
