# Build Review 31c · Environmental Zones

## How often would Zones appear?

**Keep the current overall frequency for another test.** In a full sweep of generated sites, the draft would put a Zone in **34.0% to 43.7%** of battles, depending on drainage. The bigger issue is how often the terrain gives either side a reason to act differently.

| Encounter | Sites | Drawn | Fight first | Drain first | [Interactable] |
| --- | ---: | ---: | ---: | ---: | ---: |
| Overworld | 24,576 | 43.7% | 43.7% | 43.7% | 21.7% |
| Optional dungeon | 23,478 | 49.6% | 46.4% | 29.8% | 20.1% |
| Guardian | 4,096 | 28.3% | 28.3% | 0.0% | 0.0% |
| All dungeon | 27,574 | 46.4% | 43.7% | 25.4% | 17.1% |
| All sites | 52,150 | 45.1% | 43.7% | 34.0% | 19.3% |

**Drawn** counts the initial lottery. **Fight first** resolves each fight before using the wheel wherever reachable. **Drain first** uses the wheel before any fight on that floor. Both scenarios count every site once. The [Interactable] column counts sites with the Tag under either scenario.

### A player’s route matters

| First visit, 100 BP | Fights with Zones | Visits with at least one | Visits with [Interactable] |
| --- | ---: | ---: | ---: |
| Guardian only | 28.3% / 0% | 28.3% / 0% | 0% / 0% |
| One optional per floor + guardian | 42.4% / 20.1% | 77.7% / 48.9% | 33.0% / 33.9% |
| Every fight | 43.7% / 25.4% | 92.5% / 78.9% | 60.3% / 60.3% |

Each pair shows **fight first / drain first**. The middle route averages about three fights, choosing uniformly among accessible optional sites on each floor when any exist. Draining opens additional rooms. A bell objective requires draining before ringing the bell. Fighting its guardian first is legal. Draining before the guardian only on bell visits gives **19.0%** across all guardians.

### What players get today

**Live 0.8.18** has no overworld Environmental Zones. Every undrained dungeon fight gets Mist in one column with [Blind] 5. Drained fights get none. No live source is [Interactable]. The six designs tested here would replace that table for the study. No playtest changes were made.

## What changes in a fight?

I ran **5,852 scripted battles** in pairs, holding both Builds and the opening dice stream fixed. Of 2,926 pairs, 100 were Stillwater behind a flood gate. Excluding them left **2,826 reachable pairs**. Every battle finished within the command limit.

| Source | Sites | Pairs | Occupied | Numbers | Start | Winner |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ward Chimes | 3,622 | 453 | 94.9% | 93.6% | 49.2% | 15.9% |
| Ridge Gusts | 1,327 | 169 | 92.9% | 89.3% | 40.8% | 5.9% |
| Stillwater | 7,770 | 980 | 74.4% | 60.6% | 0.0% | 1.3% |
| Rally Pennants | 4,428 | 517 | 78.7% | 30.8% | 31.9% | 2.3% |
| Cinder Brands | 1,999 | 248 | 61.7% | 24.2% | 25.0% | 2.0% |
| Kiln Draft | 3,636 | 459 | 88.7% | 21.4% | 37.0% | 3.9% |
| All sources | 22,782 | 2,826 | 80.8% | 52.6% | 24.4% | 4.6% |

**Sites** counts fight-first appearances. **Occupied** includes any combatant, even briefly. **Numbers** measures a different Skill Total on a chosen Skill or different Final Degrees on a resolved effect. **Start** and **Winner** compare Enemy deployment and player victory against the matching clear fight. These measures overlap.

### What a player could notice

- In 943 pairs (33.4%) a number changed for the player or an Independent. In 1,010 (35.7%) one changed for an Enemy or its Independent. Both can happen in the same fight.
- Applying each source’s measured rates to all sites, including clear fights, gives an estimated **16.8% to 22.8%** with a direct numerical change. For the player’s side alone the estimate is **10.0% to 14.5%**. These are scripted estimates.
- A changed roll can still fail, healing can exceed missing health, and successful avoidance can leave every roll unchanged. Count positioning separately. Movement commands differed in 227 pairs (8.0%).

### Where the AI distorts the comparison

The AI adds Bane Magnitudes and subtracts Boons before considering position. A Fire benefit can attract an Enemy with no Fire Skill. In **115 of 333** Kiln Draft pairs with no Fire-labelled Action or Reaction on either side, Enemy deployment still changed. Score the actual choices available to that actor, including the AP cost of moving. Never inspect hidden opposing Skills or future rolls.

## Generation and geography

The pilot rolls one of **six fixed packages** or clear ground, then chooses among the winner’s legal layouts. There are 15 source and placement pairs, seven [Interactable]. All appeared. Changing the column changes the position of a decision. It does not create another underlying mechanic.

| Battlefield | Sites | Drawn | Fight first | Drain first | [Interactable] |
| --- | ---: | ---: | ---: | ---: | ---: |
| Riverside Plaza | 13,346 | 40.4% | 40.4% | 40.4% | 20.1% |
| Windmill Hills | 3,927 | 48.9% | 48.9% | 48.9% | 29.7% |
| Ember Foundry | 4,431 | 50.6% | 50.6% | 50.6% | 20.3% |
| Ferry Crossing | 2,840 | 40.5% | 40.5% | 40.5% | 20.4% |
| Autumn Weir | 32 | 56.2% | 56.2% | 56.2% | 31.2% |
| Flooded Belfry | 13,977 | 46.7% | 44.0% | 25.8% | 25.8% |
| Sunken Kiln | 13,597 | 46.1% | 43.4% | 24.9% | 8.1% |

### The largest sources of variation

**Water.** Flooded passages isolated 3,778 optional spawns. Of these, 743 rolled Stillwater, which the wheel removes before access. Treat these as clear for play estimates. If the design uses local features, check whether standing water can still be present at that encounter. Keep the original draw on drainage.

**Field identity.** Riverside Plaza accounted for 54.3% of overworld sites under the starting town setting. Autumn Weir appeared just 32 times, so its observed rate is unstable. Recomputing from the renderer after switching the last town to an odd ID changes 8,527 source results across the same 24,576 overworld sites. Coverage rises from 43.7% to 49.1%. Store one field identity with the encounter and use it for both art and rules.

**Repeat visits and repeated effects.** With all fights taken before drainage where possible, 2,482 of 4,096 dungeons (60.6%) repeat a source, including 1,252 of 1,386 three-floor dungeons (90.3%). These figures count repetition within one visit. A different layout still counts as the same source. Give each field more distinct tactical choices before increasing the odds.

**Crowding.** Four potential opposing columns exclude every Bane layout. Optional rates fall to zero in both dungeons, Autumn Weir and Ember Foundry. Rally Pennants survives on the other three fields. Test beneficial layouts for crowded fights. Keep safe starts and check actual movement costs separately.

## Can anyone use [Interactable]?

**10,049 of 52,150 sites (19.3%)** have the Tag. That is 44.1% of reachable fight-first sources. The Tag makes a shared source eligible for certain Skills. It supplies no free removal action. Anyone should be able to inspect the details.

| Sample | Tested | Any Remove | Remove only | Usable on a source |
| --- | ---: | ---: | ---: | ---: |
| Starting Builds | 12,288 | 10,047 | 297 | 0 |
| Basic Foe Builds | 4,096 | 2,530 | 0 | 0 |
| Opening Market inventories | 3,072 | 2,527 | 0 | 0 |

These counts include Independent Skills. A Market counts once if any offer qualifies. Builds can acquire different combinations later through growth and rewards. This sample covers the opening roster and initial offers only.

### Three separate checks

1. **The declaration.** Crawl currently refuses an environmental target if any Effect or Opposition Tag on the Skill is outside the Remove family. The SRD permits [Interactable] sources as Remove targets. It does not explicitly settle what happens to other effects in a mixed Skill. Resolve that rule before changing eligibility.
2. **The trigger.** The 297 Remove-only Builds all used the same [On Bane] [Recipient Only] [Remove Boon] Reaction with two range variants. It can strip a Boon from a recipient of the owner’s successful Bane. Terrain cannot receive that Bane. Occupancy produces no trigger.
3. **The picker.** A purpose-built [Action] [Remove] [Any] legally targeted Ward Chimes in the engine. The actual decision menu offered only the player and Enemy. Its deferred target enumeration uses the same combatant list. The 45 successful direct rules tests bypassed this menu.

### Recommendation

Keep [Interactable] eligible. Give a few fitting Builds or pieces of equipment an independently useful Remove Action that can also target a source. Maintain a way to play around every source without it. Test the same picker for immediate and deferred choices, [Automatic], [Multiremoval], empty selections, named matches and a source that disappears before release. Free inspection must never spend AP or change a pending decision.

## Which designs earn their place?

**Retain the guide’s strongest principle.** Start with a local cause and describe a legal choice that changes because of it. Measure how often an actor can actually make that choice. A changed number by itself is insufficient.

### Keep testing the clearest decisions

**Ward Chimes.** Trading Attack reliability for a better Defend made it the strongest test. It accounts for 72 of 130 winner changes. The player won 347 of 453 with Chimes and 305 without. The II + IV version changed 49 of 249 outcomes. Recheck the AI’s attraction to the shelter and both deployment orders before lowering Magnitudes.

**Ridge Gusts.** The Defend penalty gives it wider relevance than its Piercing benefit. The two layouts changed Enemy starts in 57 of 88 and 12 of 81 pairs. Compare mirrored starts before treating them as equivalent. Verify that a non-Piercing attacker can reasonably leave.

**Stillwater.** It accounts for 34.1% of reachable Zones. Two-column layouts changed arithmetic in 452 of 638 fights, versus 142 of 342 for III alone. It changed no initial Enemy deployments. Equal opposing Magnitudes cancel in the current AI’s rating, even if the actor mostly uses Boons.

### Rework the narrowest designs

**Rally Pennants.** At least one combatant had a Bolster Action or Reaction in 3,796 of 4,428 sites. Only 159 of 517 paired fights changed a number. Test whether setup is worth moving for, whether a stronger Boost overrides it and how often an Enemy stands there without a use.

**Kiln Draft.** In 2,581 of 3,636 draws, neither side had a Fire-labelled Action or Reaction. Moving the source or raising its Magnitude cannot fix that. Test a general positioning decision with a secondary Fire benefit. Do not tailor terrain to the player’s private loadout.

**Cinder Brands.** A changed number occurred on the player’s side in 57 of 248 fights and the Enemy side in four. Confirm a legal retreat before recovery. A separate critical Health test reduced Damage Value by 25 under [Reduce Recover] 10, while a Recover effect at the same 25 Degrees reduced it by 15. Reconcile the Health path with the condition’s “any other reason” text before relying on this design.

## What the guide still needs

### Keep the rules separate from the pilot

The SRD allows overlapping sources and wider coverage. One source, small layouts, the guardian whitelist and 40–50% optional weights are study choices. Keep one source for the next test. Preserve immediate occupancy, silent entry and exit, no refresh within one source, separate personal adjustments and one shared Magnitude per effect. Preserve counterplay without requiring Remove.

**Expand decisions before volume.** The designer’s examples use timing, resources, restricted movement, wide coverage and asymmetric layouts. None of the six pilot sources has its own recurring pulse or AP cost. Try original local designs in these categories one at a time. Test crossing versus staying until turn start, the AP left to escape, stacking and Reaction windows. Keep the supplied examples out of generator data.

### Resolve dependencies before integration

1. **Guardians.** Only Stillwater survives the mandatory filter. All guardians are clear after drainage. At ceilings 125 and 175, the same 4,096 layouts gave 5,482 and 6,188 required fights. Before drainage 27.7% and 27.6% rolled Stillwater. Test an additional mild, locally grounded choice that survives drainage. Preserve clear as an outcome.
2. **Steam Crab.** The current specialist selector requires Mist for this Enemy. The study held existing opponents fixed. Of 12,751 Steam Crab sites, 7,157 become clear in the fight-first scenario. Replacing Mist without a new eligibility rule could remove this specialist from the pool. Decide which actual hazards support its Flaw, then test terrain and Enemy selection together.
3. **Stability and inspection.** Lock field, draw, layout and revision together at site creation. Changing gear, visiting town, inspection and retries must not reroll them. Apply drainage at battle start. Test old saves, replacement spawns, new visits and offline replay. Both icon designs are rejected. Keep clear banners empty. Affected banners still need free access to all current effect names, Magnitudes and shared columns.

**Next test.** Hold frequency steady. Compare improved decision-making and source variety on the same seeds. Measure occupied columns, meaningful movement, legal Remove opportunities, actual casts, repeated choices, AP costs, stall risk and outcomes separately.

## How to reproduce the review

**Baseline.** MUTTS Crawl 0.8.18 at `584e046`, Node 24.22.3. Run with the included study scripts and installed repository dependencies. No Journey, save or live build is modified.

**Sites.** Seeds 0–255, Build slot equal to seed modulo three. Each fresh world has 96 Enemy sites and 16 dungeon entrances. Each entrance was measured as an alternative first visit. There are 24,576 overworld sites and 27,574 dungeon spawns, with 4,096 guardians. Initial field selection mirrors the current renderer with the starting town. A flood-fill check uses each floor’s start, walkable tiles and flooded edges. It verifies spawn reachability without simulating a walking route.

**Combat.** The independent sample kept the first eighth of a uniform hash range, avoiding a dependency on deployment seed bits. Each pair used the same fresh party, locked opponent and initial dice. One arm used the proposed source and the other clear terrain. The scripted player favors I–IV. The Enemy uses the release AI. Final Degrees were reconstructed and checked against the engine before removing terrain modifiers for comparison. The study does not model human decisions, progression, attrition or an integrated terrain picker.

**Checks.** All 102 selected repository tests passed. The study also passed 70,000 seeded placement and drainage cases, 1,152 Bane occupancy checks and 45 direct Remove uses. The diagnostics deliberately reproduce the two open issues. The 125 and 175 tests cover guardian geometry only. Group rates are conditional on the deployment bound.

~~~sh
node scripts/zone-study/check.mjs
node scripts/zone-study/access.mjs
node scripts/zone-study/diagnostics.mjs
node scripts/zone-study/sites.mjs 0 128
node scripts/zone-study/sites.mjs 128 256
for i in 0 1 2 3; do node scripts/zone-study/impact.mjs "$i" 4; done
node scripts/zone-study/routes.mjs
node scripts/zone-study/stats.mjs
~~~

**References.** [Design guide](BUILD-REVIEW-31B.md), [SRD provenance](../SOURCES.md) and the designer’s *Environmental Zones.txt* as inspiration only. Rules adapted from Chad Bearsmith’s MUTTS *Environmental Effects*, *Banes & Boons* and *Selections* under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
