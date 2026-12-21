# Environmental Zones · Design & Generation Guide

## Bane-only alternatives · 0.8.21

[Build Review 33](BUILD-REVIEW-33.md) adds 23 named hazards and 80 Bane-only outcomes across all six dungeon themes and five overworld battlefields. Keep the placement tables below. Once a slot that carries Banes has been chosen, give it a 40% chance to take its local Bane-only form. Resolve this once per source per dungeon visit or once per overworld encounter. All columns share the result. Keep clear ground, Boon-only sources, Enemy selection and drainage unchanged.

The combined catalogue has 57 names, 228 outcomes and 602 combinations of outcome and layout. The 19 Interactable names occupy the same 13 Interactable slots. Alternative hazards inherit their slot’s water and layout rules. In guardian fights each new hazard has just one Magnitude 5 Bane and never deals recurring Damage.

## Procedural archetypes · 0.8.20

Journeys started in 0.8.20 use [Build Review 32](BUILD-REVIEW-32.md). All 34 sources are archetypes. Each combines compatible effects from its own small set of options. The location tables below show the original roll for each source, which remains a possible result. The 91 layouts, 13 Interactable sources, water dependencies, theme weights and occurrence rates still apply. A returning source keeps its exact definition throughout a visit.

## One dungeon, one theme

**Build Review 31d · Approved design and generation standard.** Every new Expedition gets one theme suited to its location. That theme supplies one to three possible Environmental Zones for the entire visit. Every floor shares the same set. A dungeon can still have no environmental encounters.

A Combat Zone is one of the five battlefield columns. An Environmental Zone is a source that applies Banes or Boons to occupants of one or more columns. A theme ties several sources to one cause the player can recognize.

| Fight | Chance to roll a source | Eligible designs |
| --- | ---: | --- |
| Overworld | 15% | Features of the local battlefield |
| Optional dungeon | 25% | Designs chosen for this Expedition |
| Required guardian | 10% | Milder designs from that same set |

Roll once when creating the encounter. Clear ground stays clear. These are per-fight chances before safety checks and drainage. There is no minimum per floor or visit. The pilot permits one source per fight.

### A real visit to the Flooded Belfry

Journey seed 213, entrance 20, first visit. The **Haunted Bells** theme drew Felt Baffles and Drowned Choir. Four of the seven fights were clear, including the guardian.

| Floor | Encounters in generation order | What the player learns |
| --- | --- | --- |
| 1 | Clear, Felt Baffles in III | Muffled bells offer cover but make Actions harder. |
| 2 | Clear, Drowned Choir in III | Actions roll at +10 here. Stay until turn start and risk Psychic Damage. Draining this floor silences the choir. |
| 3 | Clear, Felt Baffles in III and IV, clear guardian | The familiar shelter now spans two columns. The same trade still applies. |

**Keep the lesson, change the position.** A returning design keeps its name, Tags, Magnitudes, timing and interaction rule. A different layout can change who benefits, how far someone must move, and whether the choice is worth an AP.

Journeys begun in 0.8.19 use these six themes with the original fixed effects. In that version, the same visit hinders Reactions and boosts Attacks. [Build Review 31e](BUILD-REVIEW-31E.md) covers the combat decisions. Older Journeys preserve their original dungeon Mist for replay.

## Designing a theme

Write one sentence explaining what is happening here, how it changes the fight and what the player can learn. For Haunted Bells, the dead still answer the bells. A clear ring helps a fighter react, a muffled alcove shields them, and water carries the answering voices.

### Give the theme a tactical identity

1. **Choose a local cause.** Start with something the approved scene and location can plausibly support. Tie a water effect to standing water, a mechanism to a working part, or a haunting to a specific sound or object.
2. **Choose a repeated decision.** Name the advantage of standing in the affected column and the reason to step out, displace a rival, or deny the position. Give ordinary characters a legal response even if they have no Remove Skill.
3. **Write a lead design.** Make it useful on its own. A player who sees just one encounter should understand the theme. Test it with a fresh character and a Basic Foe.
4. **Write related alternatives.** Vary the choice. A shelter changes where to wait, a pulse changes when to leave, and a breakable ward changes whether spending an action helps. Connect them through one cause.
5. **Check the weakest case.** Remove the preferred Damage type, the ideal Boon and all terrain-targeting Skills. Check a one-AP turn and an Enemy already in the best position. Reject designs that require a specific purchase to make progress.

### A source needs a complete definition

| Record | Required detail |
| --- | --- |
| Identity | Stable ID, revision, display name, location, theme and physical cause |
| Mechanics | Each Bane or Boon, its exact X binding, Magnitude, timing and recipients |
| Geography | Legal column sets, behavior after drainage, and where the cause can exist |
| Agency | Why [Interactable] fits, what removal changes, and the alternative without it |
| Counterplay | Legal starts, escape cost, benefit to either side, guardian eligibility and failure tests |

A different Damage type alone seldom creates another decision. Use the supplied tabletop examples for design principles only. Keep their exact packages outside the generator.

## How the generator chooses

### At dungeon creation

1. Use the Journey seed, stable entrance identity, visit number, location and generator revision. Choose one of the location’s compatible themes. The pilot gives each equal weight.
2. Pick one of its two milder designs with equal probability as the lead. Roll the total set size using the depth table. Sample the remaining designs without replacement from the other three.
3. Compose one effect set per selected source using its own draw for the visit. Generate all floors from the same set. Preserve each source’s meaning, even when it appears on several floors. Deeper visits can support more alternatives, while short visits usually teach a single idea.

| Floors | One design | Two designs | Three designs |
| ---: | ---: | ---: | ---: |
| 1 | 60% | 35% | 5% |
| 2 | 35% | 50% | 15% |
| 3 | 20% | 50% | 30% |

These set sizes and weights are pilot tuning. A selected design is eligible. It need never appear.

### At each encounter

1. Roll the appropriate 15%, 25% or 10% chance on its own seed. A miss ends the draw. Extra designs and extra layouts never inflate the chance.
2. Filter by local conditions, guardian eligibility and deployment space. Drop sources without a legal layout. If none qualify, leave the field clear. Never substitute an unrelated theme.
3. Among eligible dungeon sources give the lead two shares and each other source one. In the overworld, draw the effects for the selected source using the site seed and location. With three eligible designs, the chances are 50%, 25% and 25%. Overworld designs have equal weight within their field.
4. In floor and spawn order, avoid the previous layout of this source if another is legal. Among the rest choose a least-used layout, breaking ties on a separate draw. Use a legal repeat if necessary. Discard these counts after generation.

The process uses creation order, so the player can visit rooms in any order. A player who skips battles can still see the same formation twice. Never record a player’s viewing history to prevent this.

## Placement, timing and counterplay

**Placement.** Count the maximum columns either side could occupy, including independently placed bodies. Use the larger count, capped at five. A layout with a Bane must leave at least one clear start after subtracting that count and the covered columns from five. A required fight must leave two. Every affected column must have an adjacent clear exit. I and V are never adjacent.

A Bane in II and IV against two potential opposing columns leaves one clear start in the worst case. This works for an optional encounter. A guardian needs a narrower layout. With four opposing columns even a one-column Bane fails. A beneficial source may still fit.

| Timing | What happens |
| --- | --- |
| Deploy or enter | Apply environmental copies immediately to everyone inside, including Enemies and Independents. No entry trigger or immediate damage or healing pulse. |
| Move within one source | Keep the same effects, with no reapplication or extra pulse. |
| Start a turn | Resolve Recurring Damage and Regenerate at their usual timing, with the proper Reaction windows. |
| Leave | Lose the environmental copies immediately, with no removal trigger. Earlier Damage and personal conditions persist. |

### Test what the Magnitude changes

- **Skill Total.** Boost and Hinder apply to qualifying rolls. Check the strongest applicable modifiers. A better existing Boost can make a new position worthless.
- **Final Degrees.** Amplify and Reduce change a matching effect on the recipient. Hidden reduces incoming Skills from others, including helpful Skills. Check who is standing where at resolution.
- **Turn start.** Crossing Drowned Choir before the next turn avoids its pulse. A fighter staying there keeps the Attack benefit and faces the next pulse. Compare the cost of leaving with the risk of remaining.

Start with Magnitude 5 or 10 and test the decision before increasing it. Keep Fatigue out of Crawl. Reserve hard movement denial and compulsory AP payments for isolated tests. Never put an Environmental Bane or Boon modifier on the source itself.

## Flooded Belfry

These are three alternate visits. Choose one theme per Expedition. The first two entries in each table are eligible as leads and for guardians. The other two are optional only.

**Key.** Layout 24 covers II and IV together. Slashes separate alternative layouts. Target means [Interactable]. Wet means drainage removes the source on its own floor.

### Haunted Bells

The bell tower changes how combatants hear each other. Wait for a clear ring to react, take cover in the baffles or risk the flooded echo for a stronger attack.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Answering Bronze | 5 [Boost Reaction] | 2 / 4 / 3 | Yes | — |
| Felt Baffles | 5 [Hidden] · 5 [Hinder Reaction] | 23 / 34 / 3 | — | — |
| Mourning Rope | 5 [Hinder Action] · 10 [Boost Defend] | 2 / 4 | Yes | — |
| Drowned Choir | 5 [Recurring Psychic] · 10 [Boost Attack] | 13 / 35 / 3 | — | Yes |

### Rootbound Nave

Roots create shelter while new growth feeds on whoever stands among them. The Grafted Font rewards a longer stay but makes the next Defend harder. Briars make a Boon more potent at a cost each turn.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Bark Rampart | 5 [Boost Defend] | 12 / 45 / 24 | — | — |
| Pollen Arch | 5 [Boost Action] · 5 [Amplify Bane] | 2 / 4 / 24 | — | — |
| Grafted Font | 5 [Regenerate] · 5 [Hinder Defend] | 2 / 4 | Yes | — |
| Drifting Briars | 5 [Recurring Piercing] · 10 [Amplify Boon] | 23 / 34 / 3 | — | Yes |

### Broken Wards

Cracked inscriptions alter the strength of Banes and Boons. A fighter can accept the risk of Bleeding Script to improve an incoming Boon, then leave before an Enemy exploits the same opening.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Lintel Seal | 5 [Reduce Bane] | 135 / 24 | Yes | — |
| Bleeding Script | 5 [Amplify Boon] · 5 [Amplify Bane] | 23 / 34 / 3 | — | — |
| Inverted Rune | 10 [Boost Attack] · 10 [Reduce Boon] | 13 / 35 / 3 | Yes | — |
| Ink Reflection | 10 [Boost Bolster] · 5 [Hinder Defend] | 24 / 3 | — | Yes |

## Sunken Kiln

Choose one theme for the entire Kiln. The first two designs in each table can lead or appear in a required fight if selected. Water can vanish while the machinery, glass and chains remain.

**Key.** Layout 35 covers III and V together. Slashes separate alternatives. Target means [Interactable]. Wet means the source needs standing water.

### Steamworks

Timing an Action with the pistons helps it land and steadies the fighter against Banes. Steam obscures both sides of a shot. The valve has a removable mechanism. Water from the flooded floor carries the heat beyond the machinery.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Piston Rhythm | 5 [Boost Action] · 5 [Reduce Bane] | 2 / 4 / 24 | — | — |
| Scalding Haze | 5 [Blind] | 23 / 34 / 3 | — | — |
| Shrieking Valve | 10 [Blind] · 10 [Hidden] | 2 / 4 | Yes | — |
| Boiling Runoff | 5 [Recurring Fire] · 10 [Reduce Bane] | 24 / 3 | — | Yes |

### Shattered Glass

Glass can shield a fighter, concentrate an attack or fall as dangerous shards. Under Glass Rain a defender trades stronger Reactions for the risk of another turn of Slashing Damage.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Smoked Glass | 5 [Hidden] | 2 / 4 / 3 | Yes | — |
| Focusing Lens | 5 [Boost Attack] · 5 [Hinder Defend] | 2 / 4 / 24 | — | — |
| Glass Rain | 5 [Recurring Slashing] · 10 [Boost Reaction] | 13 / 35 / 3 | — | — |
| Glare Pool | 10 [Boost Defend] · 5 [Blind] | 23 / 34 / 3 | — | Yes |

### Chain Hoists

The drum marks when to strike or brace. A hanging platform favors acting before a rival, and moving weights make lingering dangerous. An exposed chain gives leverage for a stronger Action at the cost of defense.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Signal Drum | 5 [Boost Attack] · 5 [Boost Defend] | 2 / 4 / 24 | Yes | — |
| Swinging Gantry | 5 [Boost Action] · 5 [Hinder Reaction] | 13 / 35 / 3 | — | — |
| Plunging Weights | 5 [Recurring Bludgeoning] · 10 [Boost Attack] | 24 / 3 | — | — |
| Haul Chain | 10 [Hinder Defend] · 10 [Boost Action] | 2 / 4 | Yes | — |

## Overworld battlefields

Roll once per generated encounter, at 15%. Choose from the local field’s legal designs with equal weight. The dungeon theme ends at the exit. Environmental effects remain exclusive to combat.

**Key.** Layout 135 covers I, III and V together. Target means [Interactable]. The dungeon wheel has no effect on these outdoor sources.

### Riverside Plaza

Open paving gives a clear line of attack. Canvas along the stalls offers shelter.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Drill Lines | 5 [Boost Attack] · 5 [Hinder Bolster] | 23 / 34 / 3 | — | — |
| Canvas Awnings | 5 [Hidden] | 2 / 4 / 24 | Yes | — |

### Windmill Hills

Pennants coordinate an answer. Gusts help Piercing attacks but expose the defender.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Signal Pennants | 10 [Boost Bolster] · 5 [Boost Reaction] | 135 / 24 | Yes | — |
| Ridge Gusts | 10 [Boost Piercing] · 5 [Hinder Defend] | 13 / 35 / 3 | — | — |

### Ferry Crossing

Rails give a stable position. Spray makes it harder to target another combatant.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Ferry Rails | 5 [Reduce Bane] | 2 / 4 / 24 | — | — |
| Bow Spray | 5 [Blind] · 5 [Boost Defend] | 23 / 34 / 3 | — | — |

### Autumn Weir

A working alarm gives time to react. Drifting leaves favor setting up over attacking.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Sluice Alarm | 5 [Boost Reaction] | 24 / 3 | Yes | — |
| Leaf Eddies | 5 [Amplify Boon] · 5 [Hinder Attack] | 13 / 35 / 3 | — | — |

### Ember Foundry

Use the hearth as cover or risk a shower of sparks to strengthen a Bolster roll.

| Source | Magnitude and condition | Layouts | Target | Wet |
| --- | --- | --- | --- | --- |
| Forge Shelter | 5 [Boost Defend] | 2 / 4 / 24 | — | — |
| Sparking Flue | 5 [Recurring Fire] · 10 [Boost Bolster] | 24 / 3 | Yes | — |

## Interaction and shared effects

**Inspection is always free.** Under each affected banner, offer the source name, Environmental Tags, current Magnitudes, exact Banes and Boons, timing and all covered columns. A clear column has no mark, control or focus stop. Preserve the current target, scroll position, AP and pending Reaction. All previous drawings, including the nine in 31e, are retired. Use the approved 31f v2 EZ label inside the adaptive frame. Center the visible lettering, excluding its drop shadow. The marker indicates the presence of an Environmental Zone. Inspection gives its precise effects and targeting rules.

### Applying the effect to an occupant

Track each source separately from personal conditions. Personal Amplify or Reduce Environmental modifiers change only that occupant’s copy. An adjusted value at or below zero has no effect. Keep the source intact. The same-name stacking rules still apply. A protected environmental copy cannot be inactivated, removed from its occupant or spent as a cost.

### Targeting the source

1. Only a source with [Interactable] can be targeted by an eligible [Remove], [Remove Bane], [Remove Boon] or [Remove X] Skill. Check range against every covered column. One in range suffices. Offer the shared source once.
2. Preserve ordinary selection rules. A flexible Remove can choose nothing. [Remove X] takes its named match automatically. [Automatic] immediately takes its eligible targets and selections. Apply the SRD 40–41 rules for simultaneous selections and deferred targeting.
3. Reduce each successfully removed effect by one Magnitude per five Final Degrees, rounded up. Update every affected column and occupant. Drop only exhausted effects. The last effect disappearing also removes the source from inspection and targeting.

**Example.** A Shrieking Valve in II grants [Hidden] 10 and imposes [Blind] 10. Removing the Boon with 26 Final Degrees leaves [Hidden] 4. The Bane remains at 10. If the source instead spans two columns, as Signal Drum can, both positions share the change. A separate encounter starts with its own full-strength copy.

### Current limits in Crawl

Only Skills whose Effect and Opposition Tags are all Remove variants can target an [Interactable] source, including deferred choices. One in eight town inventory rolls in new Journeys offers the 100 BP, four-charge Unweave tool in the third slot at the usual 200 Wealth price. It also works on personal conditions. Equipment access is optional and every encounter remains playable without it.

## Persistence and fair encounters

### What stays fixed

| Event | Required behavior |
| --- | --- |
| Create an overworld encounter | Bind its battlefield, source and layout to its site and replacement seed. Use the same identity for art, inspection and combat. |
| Enter a dungeon | Determine the theme and set once. Assign all encounter plans in stable order. Keep the Expedition’s generator revision. |
| Change floor, inspect, save or resume | Restore the same theme, definitions, assignments and water levels. Never spend combat dice or reroll on a gear change. |
| Turn a wheel | Suppress water-dependent sources on that floor only. Keep other draws intact. No reroll. |
| Resolve a fight | Discard changes to that fight’s source. Other encounters with the same design retain their own Magnitudes. |
| Depart and re-enter | Generate a new Expedition with a fresh theme draw. The same theme can recur by chance. Keep the entrance and location identity. |
| Replace a defeated overworld Enemy | Draw for that replacement. Preserve every surviving encounter. |

**Flood gates.** At creation, trace accessible ground from each floor entrance with the flooded passage closed. A spawn behind that passage cannot use a water-dependent design. This avoids assigning an effect that must disappear before the player can reach the battle.

### Encounter construction

- Resolve location from persistent geography. A change of town must never change a surviving Enemy’s terrain. Keep generation separate from art selection.
- Steam Crab can enter the Basic Foe draw only where an Environmental Bane gives Porous Gills a purpose. The Crab is a single-body replacement. Draining the floor later keeps the same opponent.
- Score positions using the actor’s own available Skills, actual modifiers, legal range and AP cost of moving. A numerical benefit for an unusable Skill has no tactical value. Preserve hidden Enemy Builds and future rolls.
- Keep all safe starts available. Check ordinary movement, forced movement, Independents, groups and both deployment orders separately. A legal adjacent column says nothing about whether a Stationary Independent can move.

## Measured encounter frequency

The isolated generator ran on **512 new Journeys, 8,192 first-visit dungeons and 104,201 Enemy sites**. Each entrance was evaluated as an alternative first visit. This gives every site equal weight. A player who skips fights will see a different mix.

| Encounter | Sites | With a source | Fight first | Drain first |
| --- | ---: | ---: | ---: | ---: |
| Overworld | 49,152 | 7,472 | 15.2% | 15.2% |
| Optional dungeon | 46,857 | 11,579 | 24.7% | 23.2% |
| Guardian | 8,192 | 789 | 9.6% | 9.6% |
| All dungeon | 55,049 | 12,368 | 22.5% | 21.1% |
| All sites | 104,201 | 19,840 | 19.0% | 18.3% |

**Fight first** takes every reachable fight before using the wheel and the remaining ones afterward. **Drain first** uses the wheel before all fights on a floor. In the second case 729 sources disappear. Guardians keep their milder, water-independent effects. The two 256-world sets produced 19.06% and 19.02% overall before drainage.

### What one dungeon feels like

| Route | Visits with a Zone, fight first | Visits with a Zone, drain first |
| --- | ---: | ---: |
| Only the guardian | 9.6% | 9.6% |
| One optional per floor plus the guardian | 46.7% | 45.5% |
| Fight every Enemy | 74.7% | 72.8% |

The middle route chooses uniformly among accessible optional fights on each floor where any exist. It averages about three encounters. This is a calculated expectation under that choice rule. It does not predict player behavior.

**In full clears before drainage**, 2,076 visits had no Zone, 2,573 had one affected fight and 3,543 had two or more. Longer dungeons give the theme more room to return. At least one source appeared in 51.5% of one-floor visits, 80.8% of two-floor visits and 92.0% of three-floor visits.

**[Interactable]** occurred in 7,676 sites, or 7.4% of all sites. This measures the presence of a targetable design, independent of the player’s ability to remove it.

## Repetition that helps players learn

A returning source keeps its rules across floors. Its position can change. The generator can reinforce the dungeon’s identity while leaving the number of environmental encounters unchanged.

| Method | Visits with the lead | A source recurs | Same source and layout recur |
| --- | ---: | ---: | ---: |
| Equal source weights, random layouts | 4,896 | 2,822 | 1,502 |
| Double lead weight, random layouts | 5,368 | 2,915 | 1,596 |
| Double lead weight, avoid previous layout | 5,368 | 2,915 | 713 |
| Double lead weight, favor least-used layouts | 5,368 | 2,915 | 411 |

All four used the same 8,192 visits. Each produced 6,116 visits with an environmental encounter. The last two methods also used exactly the same sources as the second. They changed only placement.

### Why choose the last method?

**Recognizable.** In visits with at least one affected fight, the lead appeared in 87.8%. A second effect can still emerge from the same cause. In 1,588 visits players taking every fight could encounter two or more distinct designs.

**Varied.** The same source and layout recurred in 5.0% of all visits, down from 19.5% under weighted random placement. Exact repeats remain legal if layouts run out. In four cases, the next copy of a source had to repeat its previous position because only one legal layout remained.

**Stable.** Reverse-order generation checks reproduced every initial visit. In a separate layout test covering 2,048 visits, 1,218 of 1,792 successive entries changed theme. The other 574 drew the same theme again. Returning to an entrance can feel familiar without forcing a different outcome or keeping a history of earlier visits.

### When to revise a theme

If a short visit feels empty, check its route before raising encounter rates. If it feels repetitive, check how often the same choice occurs in the same columns. When a new source changes only the name, add a new trade or omit it. Preserve clear ground in either case.

## Revisions from combat testing

### Keep a one-AP escape

The first versions of Mourning Rope, Shrieking Valve and Haul Chain used [Compel X]. In Crawl, one compulsory payment costs one AP when able. A protected environmental copy can still be there next turn. In all six single-column test cases, an actor with one AP could no longer step out. Two AP allowed payment and a move.

The revised rope hinders Actions, the valve impairs targeting through steam, and the chain makes Defend harder. These costs keep the benefit and the identity of each location. The compulsory versions remain stress tests only. This decision applies to the pilot’s terrain. Ordinary [Compel X] Skills are unchanged.

### Give a position more than one use

Piston Rhythm and Signal Drum often overlapped with a fighter’s existing Boost. The experiment below used the same 256 fights for each variant. Each cell counts fights in which a chosen Skill Total or resolved Final Degrees changed. A larger number of changes alone does not establish balance.

| Design | Initial Boost 5 | Boost 10 | Two benefits at 5 |
| --- | ---: | ---: | ---: |
| Piston Rhythm, 116 pairs | 12 | 14 | 96 |
| Signal Drum, 140 pairs | 13 | 17 | 119 |
| Combined, 256 pairs | 25 | 31 | 215 |

**Selected for review.** Keep the original Boost at 5. The piston’s steady rhythm also reduces incoming Banes. The drum now cues both Attack and Defend. These paired benefits stay available during the same visit regardless of which Build the player chose.

### What the tests establish

The 31d set has 91 layouts. All 93 affected starting positions with a Bane allowed an ordinary mobile actor to pay one AP and leave in the isolated test. There were 2,926 deployment mask checks and 26 turn-start pulse checks. Direct engine tests verified 49 successful Remove uses and rejected 108 attempts against natural or otherwise ineligible sources. The direct tests use a purpose-built Skill and bypass the player menu.

## Results and review boundary

The 31d pass used 1,570 matched pairs of battles. For updated results with the revised Enemy decisions, see [Review 31e](BUILD-REVIEW-31E.md). The main sample contained 1,203 randomly selected affected sites. Another 367 pairs increased coverage of uncommon designs. Each pair used a fresh party, the same Enemy and the same initial dice stream, once on the proposed terrain and once on clear ground.

| Main sample | Pairs | Share |
| --- | ---: | ---: |
| Someone occupied an affected column | 983 | 81.7% |
| A chosen Skill Total or resolved Final Degrees changed | 766 | 63.7% |
| A matching turn-start pulse resolved | 69 | 5.7% |
| Enemy deployment changed | 299 | 24.9% |
| Movement commands changed | 114 | 9.5% |
| The winner changed | 68 | 5.7% |

Measures overlap. **802 of 1,203 pairs** had a numerical change or a matching pulse. A changed number can still yield the same result. A matching pulse can overlap with a personal condition. A player who avoids a hazard entirely can make a good decision without changing any rolls.

The player won 809 times with the proposed terrain and 813 times on clear ground. Fights averaged 3.33 and 3.29 normal rounds. All three revisions completed every battle within the 1,500-command limit. These are scripted tests with the existing Enemy AI. They establish basic operability and identify tuning risks. They cannot establish human win rates or whether a theme feels memorable.

### Release checks · 0.8.19

The [production generator](../src/encounters/zonePlan.ts) uses the same catalogue as the studies. A visit keeps its theme and plans in memory. A save stores the generator revision and commands, then reconstructs the same terrain and changes on load. If a larger party would exhaust the safe deployment allowance, suppress that encounter’s hazardous source without drawing a replacement.

Run `node scripts/zone-study/release.mjs 64` to compare the current generation path with the approved placement study. Across seeds 0–63, all 19,329 site results matched. All 34 designs and six themes appeared. The 12,288 overworld sites include one high-BP replacement sweep per seed using synthetic BP values. The sweep generated 1,290 group encounters, 187 with a source. The dungeon sample uses 1,024 visits, including repeat-visit seeds.

| Site | With a source before drainage | Total | Observed |
| --- | ---: | ---: | ---: |
| Overworld | 1,845 | 12,288 | 15.0% |
| Optional dungeon | 1,514 | 6,017 | 25.2% |
| Required guardian | 120 | 1,024 | 11.7% |

These are sample frequencies. The configured draws remain 15%, 25% and 10%. Simulated drainage cleared 93 sources. The original browser check removed Recurring Fire from Sparking Flue in II and IV, leaving Boost Bolster. The [current check](../tests/zones.spec.ts) exercises the same flow with Cinder Vent.

## Reproducing the study

**Baseline.** MUTTS Crawl 0.8.18 at `584e046`, Node 24.22.3 and the study scripts in the evidence package. Run from the repository root with dependencies installed.

**Generation.** Journey seeds 0–511 use slot equal to seed modulo three. The census calls the Journey, world and Expedition generators with their initial opponents. Each world contributes 96 overworld sites and 16 alternative first visits. Flood checks use ground connectivity with flooded passages closed. A separate test uses repeated layout generation at ceilings 100, 125 and 175 with occupancy bounds from one to five.

**Combat.** A separate deterministic draw sampled approximately one in 16 affected sites. Individual designs were supplemented up to 36 cases where possible. Autumn Weir had eight affected sites, so both of its sources were also checked on 64 controlled matchups each, outside the main estimate. The player policy favors columns I–IV. Combat simulations exclude earned progression and player-directed removal.

~~~sh
d=scripts/zone-study
for start in 0 128 256 384
do
  node "$d/sites.mjs" "$start" "$((start+128))"
done
node "$d/themes/survey.mjs"
node "$d/themes/verify.mjs"
node "$d/themes/reference.mjs"
for pass in --stress --middle --final
do
  for i in 0 1 2 3
  do
    node "$d/themes/fights.mjs" "$i" "$pass"
  done
  node "$d/themes/fights.mjs" check "$pass"
done
for i in 0 1 2 3
do
  node "$d/themes/options.mjs" "$i"
done
node "$d/themes/compare.mjs"
~~~

**Sources.** The designer’s *Environmental Zones.txt* informed the design principles. Rules adapted from Chad Bearsmith’s MUTTS *Environmental Effects*, *Banes & Boons* and *Selections* under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [provenance](../SOURCES.md).
