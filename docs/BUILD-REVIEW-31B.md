# Build Review 31b · Historical environmental study

**Superseded.** Use the [current guide](ENVIRONMENTAL-ZONES.md) for new designs.

## The decision comes first

**Draft 02 · Reviewed in [Build Review 31c](BUILD-REVIEW-31C.md).** The six packages and weights are test inputs. The generator audit explains how often they survive placement and drainage, affect play and can be targeted. The two Study 02 icons were rejected. No art or generator changes have been approved for integration.

**Design goal.** Let players see where the battlefield matters before they commit to a position. A mark beneath a banner opens the details of that Environmental Zone. Clear ground needs no mark.

A **Combat Zone** is one of the five columns. An **Environmental Zone** is a named source affecting one or more columns. For example, columns II and IV can share one set of Ward Chimes. Weakening its defensive benefit changes both columns.

### Design for a choice

Rowan can hold II for a stronger Defend, step into III to attack at full strength, or spend an action weakening the chimes for everyone. If the Enemy is already in IV, removing the defensive Boon could be worth more than moving. A character without Remove can still fight, reposition or exploit the same protection.

### What changed

- The designer’s examples teach principles of placement, timing and interaction. Keep their exact designs out of generation.
- **[Interactable] is eligible.** Only suitable Skills can affect the source. Any player may inspect it freely.
- The six new designs here are test cases for the method. The rules, proposed tuning and interface study are separate. Playtest 0.8.18 still generates dungeon Mist only.

## How to author a source

Start with a feature that belongs at the site. Explain what it does to someone standing there, then choose the smallest set of effects that creates a meaningful decision. Write one complete case before adding variations.

### Worked design · Ward Chimes

| Design question | Proposed answer |
| --- | --- |
| What creates it? | Suspended bells project a protective rhythm down two aisles of the Flooded Belfry. |
| What changes? | Defending to the rhythm is easier. Breaking it to attack costs accuracy. |
| Which columns? | Try II and IV for two shelters sharing a single ward. Try III alone for a contested center. |
| What applies? | Boon [Boost Defend] 10 and Bane [Hinder Attack] 5, while inside. |
| Why [Interactable]? | The ward can be disrupted. Weakening either effect changes the tactical value of both shelters. |
| What can either side do? | Use protection, relocate before attacking, force a rival into the ward, or target the source with an eligible Remove Skill. |
| What if nobody has Remove? | Keep an accessible gap. A fight must remain playable even if the source stays at full strength. |
| What would fail review? | A position where neither side can make progress through the improved defense, or a penalty that unduly punishes the only legal start. |

### Test originality before adding a design

Describe the best action on clear ground and one situation where a different action becomes attractive here. Compare timing, recipients, affected rolls, placement and counterplay with existing designs. A different name, element, mirrored position or color alone rarely earns a new design.

Record a stable source ID and revision, place, cause, supported Tag bindings, Magnitudes, allowed placements, interaction, drainage response, tactical purpose and test cases. Keep examples used for research outside the runtime tables.

## Rules the generator must preserve

MUTTS defines occupancy and interaction. The source limit, placements and draw weights in this study are proposals for Crawl.

| Event | Resolution |
| --- | --- |
| Deploy or enter | Apply the source to every occupant, including Enemies and Independent Skills. Entry creates no trigger and no ordinary on-application effect. |
| Move within one source | Keep its effects. A direct move between covered columns cannot refresh them. |
| Begin a turn | Resolve applicable recurring effects and their Reaction windows at their proper time. Entry gives no immediate pulse. |
| Leave | Lose that source’s effects immediately without a removal trigger. Preserve personal conditions and effects already resolved. |

### Two different places to apply a change

**An occupant.** Apply personal environmental adjustments to that recipient only. A character with [Reduce Environmental Bane] 3 suffers [Hinder Attack] 2 from Ward Chimes. The source still has Magnitude 5. An adjusted value at or below zero has no effect on that occupant. Protected copies cannot be picked off the character, paid as costs or inactivated.

**The shared source.** Only [Interactable] permits targeting with eligible [Remove], [Remove Bane], [Remove Boon] or [Remove X] Skills. Check range against every covered column. One reachable column is enough. Resolve the source once, regardless of how many columns qualify. Follow normal selections, including the automatic named match of [Remove X] and the option to select nothing on ordinary flexible Remove.

**Crawl implementation gap.** The current rules engine requires every Effect and Opposition Tag on a terrain-targeting Skill to be a form of Remove. This is an engine constraint. The SRD does not explicitly define how to resolve a mixed Skill against terrain. The ordinary target picker also omits sources. Never infer player access just from the presence of a Remove Tag.

A successful removal reduces the selected Magnitude by **one per five Final Degrees, rounded up**. Update every covered column and occupant. Drop only exhausted effects. After the last effect disappears, remove every associated mark and stop offering the source as a target.

**Never assign** Amplify or Reduce Environmental Bane or Boon to the source itself. Keep Fatigue out of Crawl. Preserve normal matching-copy rules and the distinction between a modifier to Skill Total and a modifier to Final Degrees.

## Generate a decision, then a layout

Build a small family of compatible situations per local feature. Pick a decision, its cause, a coherent effect package and the positions that express it. This pilot samples prevalidated packages and placements. The examples below were created for this test.

| Study source | Columns | Base effects | Decision |
| --- | --- | --- | --- |
| Ward Chimes ★ | II + IV / III | [Boost Defend] 10 and [Hinder Attack] 5 | Stay sheltered, step out or break one part of the ward. |
| Stillwater | II + III / III + IV / III | [Reduce Bane] 5 and [Reduce Boon] 5 | Resist incoming Banes at the cost of weaker Boons. |
| Rally Pennants ★ | II / IV | [Boost Bolster] 10 | Set up from the rally point or deny it to the opposition. |
| Ridge Gusts | I + III / III + V | [Boost Piercing] 10 and [Hinder Defend] 5 | Trade defensive reliability for a Piercing shot. |
| Kiln Draft | II / IV / II + IV | [Boost Fire] 10 and [Amplify Fire] 5 | Improve Fire rolls while becoming more vulnerable to Fire. |
| Cinder Brands ★ | III / II + III / III + IV | [Reduce Recover] 10 | Step away before recovery or remove the shared penalty. |

**★ means [Interactable] in this table.** A slash separates possible placements. Both occupants receive the same base rules, and each applies their own adjustments. These six sources yield 15 placements. Seven placements support targeting the source.

### Creating useful variations

Vary **where** a decision occurs before changing its rules. In III, a single ward makes opponents compete for one position. In II and IV they can use separate shelters. A single successful Remove still changes both.

Vary **what** a decision costs only when the local cause supports it. A dispellable ward and ordinary wind have different counterplay. Give each version an explicit reason for its interaction rule. Avoid an independent coin flip for every Tag.

## Where a source belongs

**Proposed weights for the study.** Each row totals 10 before filtering. The last column counts [Interactable] draws in 1,000 optional solo trials per field before drainage. Clear ground remains eligible everywhere. These figures describe the sampler, not the live playtest.

| Battlefield | Clear | Chimes | Water | Rally | Gusts | Draft | Brands | Interactive draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Flooded Belfry | 5 | 3 | 2 | — | — | — | — | 304 |
| Sunken Kiln | 5 | — | 2 | — | — | 2 | 1 | 101 |
| Windmill Hills | 5 | — | — | 3 | 2 | — | — | 335 |
| Riverside Plaza | 6 | — | 2 | 2 | — | — | — | 206 |
| Ferry Crossing | 6 | — | — | 2 | 2 | — | — | 209 |
| Autumn Weir | 5 | 2 | 3 | — | — | — | — | 200 |
| Ember Foundry | 5 | — | — | — | — | 3 | 2 | 196 |

### Use local facts

- **Bells and water.** A ward needs a plausible bell, gate or other resonator. Stillwater needs standing water at the site. A drained dungeon floor suppresses it. The bells can continue to ring.
- **Roads, crossings and hills.** Place rally effects along traveled routes where a signal could be seen. Place gusts on exposed approaches. Resolve the Causeway to its actual field first.
- **Heat and machinery.** An open furnace can drive the Kiln Draft. A removable brand represents a worked seal in the masonry. The ambient draft remains even if nobody has Remove.

### Keep probabilities legible

Roll the source first, then its placement. A source with three placements receives the same total weight as an equally weighted source with one. Filtering changes the denominator. Never reroll a clear result to meet a content quota.

Review the location and its art before accepting a source for production. A table entry proposes a pairing. It cannot establish that the field already communicates the cause convincingly.

## Generating a fair encounter

1. **Resolve the site.** Identify the actual field, its available features, encounter identity, mandatory status and Enemy package. Seed terrain independently of combat dice, Builds, loot, names and geography.
2. **Build the local list.** Retain clear ground. Admit approved packages that belong here, with [Interactable] where the cause supports it. Never check whether the player bought a counter before choosing the terrain.
3. **Check deployment.** Bound the columns the opposing side could occupy before each side deploys. Include independently placed bodies. Use the larger bound, capped at five. Never assume figures will stack.
4. **Keep an escape.** For a source with a Bane, each affected column must neighbor an unaffected one. Do not wrap I to V. Check that the effect cannot prevent an ordinary departure. Verify movement and AP availability in combat tests.
5. **Draw once.** Drop designs with no eligible placement. Draw by remaining weight, then choose uniformly among that design’s legal placements on a separate random stream. If only clear ground remains, use it.
6. **Keep the original draw.** Fix the recipe for the site’s lifetime. At combat start apply the current water level without rerolling. Reloading, changing equipment or inspecting a mark cannot change the draw. Generate anew at actual replacement or dungeon re-entry.

### Proposed limits for this pilot

For a source with a Bane, require **5 − covered columns − possible opposing columns ≥ 1**, or **≥ 2** for a required fight. This checks geometric space. It cannot guarantee that a build can reach a target or afford movement.

Use one source at most. For the first required-guardian tests, allow Clear and locally supported Stillwater only. This narrow test set is a tuning choice. [Interactable] is a valid property for future guardian designs too.

**Reproducible draw.** For Flooded Belfry seed 1, one opposing column allows Ward Chimes in II and IV. With three possible opposing columns, the pair fails the test and this seed instead places the ward in III. The same seed in a mandatory context gives Clear. These are independent creation cases.

## How to evaluate new designs

### Tune impact, coverage and interaction together

Use the SRD’s sample Magnitudes of 5, 10, 15, 20 and 25 as reference points. Start low. A five-point change to Skill Total, a five-point change to Final Degrees and a compulsory AP payment affect play in different ways. A single column can still dominate a fight if it is the only position in range.

| Decision | Test before widening the pool |
| --- | --- |
| Hold or move | Compare what the actor can legally do now with what remains affordable after an ordinary move. Check retaliation and the opponent’s reach. |
| Contest a benefit | Test claiming the position, sharing it with an opponent and pushing a rival away. A stronger existing Boost can erase the benefit. |
| Accept a trade | Price each effect against a real Skill. An actor without a Piercing Skill gets no matching benefit from Ridge Gusts and still risks weaker Defend rolls. |
| Spend a Remove | Compare the cost with leaving. Count every combatant helped or hurt across the full source. An opponent in IV can benefit when I remove the Attack penalty from II. |
| Wait for timing | For future recurring designs, compare crossing a column safely with beginning a turn inside. Keep ordinary movement possible even if neither side has Remove. |

### A useful Enemy decision

A defender can stay under Ward Chimes while a rival attacks from clear ground. If the rival needs to close distance, entering the other shelter changes both combatants’ incentives. Removing [Boost Defend] leaves the Attack penalty intact. That can favor the attacker already standing outside.

Current Enemy position scoring adds Bane Magnitudes and subtracts Boon Magnitudes. It misses this distinction. Before integration, compare legal options, effective modifiers and AP costs using visible circumstances and the acting side’s own Skills. Keep hidden Enemy Skills, Flaws and future dice private.

**Reject a design** if it routinely locks an actor out of play, depends on a specific starting purchase, creates an indefinite exchange, or offers no meaningful alternative to standing still.

## Evidence from the new study

**2,048 scripted fights.** We tested 64 fixed pairings of fresh characters and Basic Foes across 15 new placements and clear ground. Each pairing used the same initial dice stream twice. The second player policy preferred a clear start whenever the first would begin under a Bane. Later choices followed the same policy.

| Example | Wins, usual | Wins, prefer clear | Longest, usual | Longest, prefer clear |
| --- | ---: | ---: | ---: | ---: |
| Clear | 43 | 43 | 10 | 10 |
| Chimes II + IV | 48 | 49 | 15 | 14 |
| Chimes III | 47 | 48 | 14 | 14 |
| Stillwater II + III | 41 | 42 | 10 | 10 |
| Pennants II | 45 | 45 | 10 | 10 |
| Gusts I + III | 42 | 44 | 9 | 10 |
| Draft II + IV | 44 | 44 | 10 | 10 |
| Brands III + IV | 44 | 47 | 10 | 10 |

Wins are out of 64. Length counts normal rounds after Deployment and Surprise. No fight hit the 1,500-command stop. The usual script favors I–IV. Results describe pacing in this sample and cannot predict human outcomes.

**What deserves another look?** Chimes produced the longest fights. Compare the time spent reaching an opponent with the time spent overcoming defense. Check how often the player or Enemy would actually choose to weaken the source once the target picker supports it.

### Separate interaction and placement checks

- **45 successful Skill uses** checked general, Bane, Boon, named and same-column Remove, including optional empty selections. Tests also checked attack rejection, protected copies and shared updates. Natural sources rejected attempted removal.
- **70,000 seeded cases** covered optional and required contexts across seven fields and five occupancy bounds. All 15 placements appeared. All 1,152 admitted Bane and occupancy combinations preserved the proposed minimum space.

The automated duel policy cannot choose environmental targets yet. These fights measure passive exposure and positioning. The separate rules tests demonstrate the effect of actually targeting a source.

## Reading the field

**Show only active sources.** Place one inspection mark directly under each affected banner. Leave clear ground empty, with no hidden button, focus stop or shortcut. Preserve numerals, occupant counts, target corners and selected positions.

**Presentation pending.** Both Study 02 icon treatments were rejected. Preserve the inspection requirement. Display the source name, Environmental Tags, each current Magnitude and condition, and every covered column together. Allow inspection regardless of Skill access. Closing a panel must preserve the active choice and spend no AP. If one effect is exhausted, keep the surviving effect visible in all columns. When none remain, remove all associated controls.

## Acceptance and reproduction

### Before integrating

- **Generation.** Approve the location pairings, names, packages, placements and probabilities separately. Preserve the site on reload. Verify re-entry, replacements, drainage and replay of pre-existing Journeys.
- **Targeting.** Offer eligible sources once each in the live Remove target picker. Keep inspection free and independent from declaring a Skill. Recheck range, optional matches, [Remove X], [Automatic], [Multiremoval], immediate and deferred selections, and exhaustion at release.
- **Tactics.** Check both deployment orders, mirrored starts, groups, Independent Skills, guardians and characters with and without legal Remove Skills. Test the value of targeting a source for either side.
- **Presentation.** Derive the panel, previews and log from current state. Display relevant personal adjustments without exposing hidden Enemy data. Preserve selection, AP and Reaction windows. Test physical phones, all seven palettes, offline play and saves.

### Historical verification of rejected artwork

The exported HTML uses three approved fields, deployment, combat and an eight-occupant column. Four Chromium profiles covered 768 display states and 864 inspections. Checks included keyboard, emulated touch, the native minimum, inactive columns, partial removal and the last effect disappearing. No revision has been integrated into the live build.

### Reproduce from the repository root

Use Node 24 with project dependencies. See the [audit](BUILD-REVIEW-31C.md) for site sampling and paired combats.

~~~sh
node scripts/zone-study/check.mjs
node scripts/zone-study/duels.mjs
node scripts/zone-study/duels.mjs --avoid
~~~

**Sources.** Design principles informed by Chad Bearsmith’s *Environmental Zones.txt*. Rules adapted from MUTTS *Environmental Effects*, *Banes & Boons* and *Selections* under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [sources and revisions](../SOURCES.md).
