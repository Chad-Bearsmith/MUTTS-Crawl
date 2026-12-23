# Procedural Generation and Naming

Use the [Environmental Zones design and generation guide](ENVIRONMENTAL-ZONES.md) for terrain studies. The [earlier frequency audit](BUILD-REVIEW-31C.md) records the previous draft. Develop original designs from local features. Include [Interactable] where the source can be disrupted. Mark affected columns only. New Journeys combine [archetype effects](BUILD-REVIEW-32.md) and [local Bane-only alternatives](BUILD-REVIEW-33.md).

**Build the facts first. Name what the player can see.** Handcraft words, visual motifs, room pieces, Tags and constraints. Let the seed combine them. Prefer a precise, familiar name over an unusual one that gives the wrong impression.

Bellwater applies these rules to generated Skill names and starting choices. [Setting examples](../src/settingNames.ts) test naming for future content. The [development guide](GUIDE.md#journey) describes the current headless pilot. The following world rules guide the playable rebuild.

## Environmental encounter design

Assign one location-compatible theme to the entire generated Expedition. Draw one to three related designs once and keep their mechanics consistent across floors. Recurrence is allowed. Vary the columns when legal. Leave room for a wholly clear visit. The reduced draw chances are 15% for overworld fights, 25% for optional dungeon fights and 10% for required guardians. Use the guardian rule on every required floor.

In `crawl-64-v8`, finish placement using the same 34 source slots. Only slots that already impose Banes can draw a Bane-only alternative. Each has a 40% chance to take its local hazard form. Keep the original effects otherwise. Never reroll the encounter, layout or roster. Draw each effect slot independently from compatible options. In a dungeon the key belongs to the archetype and visit. Outside it belongs to the site and replacement seed. Preserve the original 34 variable sources for `crawl-64-v7`, fixed effects for `crawl-64-v6` and dungeon Mist for older maps. Bind each plan to its battlefield before exploration. Keep opposing bodies, flood gates and drainage in the placement checks. Use the approved centered **EZ** marker for inspection. Preserve existing v17 histories on their recorded generator.

## Dungeon routes

In `crawl-64-v9`, retain v8 encounter generation and change only the approved [floor rules](BUILD-REVIEW-34.md). Stairs and Relics need a key, the Bell needs drainage, the Seal needs no extra item. Always keep the final guardian. Reserve the key room even where the key is absent so other draws are unchanged. A Kiln can add a single dry link between adjacent rooms only if the required trip forces a repeated room, the link permits a trip without one, and it saves at most two crossings on the shortest trip. Keep the flooded vault exclusive. Prefer the longest resulting minimum trip, then the most distinct simple paths, then the first pair in room order. Existing Journeys use their recorded rules.

## Build generation

In `crawl-64-v16`, use [Build Review 59](BUILD-REVIEW-59.md) for defensive growth in standard solo and group encounters. Apply it after Flaw funding. At 150 BP and above, the archetype and construction seed can develop a guard, an evasion or a supporting Passive. At 200 BP and above, eligible wound-gated defenses can gain a complementary guard. Preserve the original budget, attacks, Flaws and specialist purchases. Direct saves and replays keep their recorded generator.

In `crawl-64-v15`, use [Build Review 55](BUILD-REVIEW-55.md) for standard Enemies, including overworld groups and dungeon guardians. Preserve specialist encounters, Flaw funding, tier budgets and the v14 Consequence rules. A stored v14 Journey continues to use the earlier generator, even for future encounters.

In `crawl-64-v14`, keep v13 Independent generation and apply [Build Review 53](BUILD-REVIEW-53.md) to personal Consequences. Prefer eligible new Banes. For repeats, keep the established family and target selection without weighting by Magnitude. Match the Bane and its specific target across the character’s own Flaws, including inactive ones. On acceptance, keep the name and Tags and add 1 Magnitude. Full removal permits fresh generation.

In `crawl-64-v13`, follow [Build Review 42](BUILD-REVIEW-42.md). Keep the v12 appearance rates and separate funding. Check the owner’s real resource spender, trigger timing and reach before offering a role. Allow deliberate forward deployment for fixed partners. Price the body separately from its first Skill. Fund that Skill exactly from the partner’s own Flaws. Vary onset, severity and exposure. At most one weakness grows, starting at Magnitude 5. Preserve the recorded generator for older Journeys.

In `crawl-64-v12`, follow [Build Review 41](BUILD-REVIEW-41.md). Choose a signature suited to the owner and preserve a legal opening. Give paid Actions their own AP with [Autonomous N] and [Self-Directed]. At creation, reserve two AP for repeatable jobs on Reward bodies of at least 175 BP. Check the resulting Defeat Threshold. Keep the original Independent appearance rates and separate Flaw budgets. Preserve the recorded generator for existing saves.

In `crawl-64-v11`, use [Build Review 40](BUILD-REVIEW-40.md) for starting and rewarded Independents. Preserve the previous personal and standard Enemy Flaw rules. Check whether the owner's Actions allow the response and whether it can reach the target. Give the two new Independent Reward options distinct jobs. Fund each Independent from one to three weaknesses on its own ledger. Later Skill grants leave those weaknesses intact.

In `crawl-64-v10`, follow [Build Review 39](BUILD-REVIEW-39.md). Select a personal Consequence from resolved events and lasting purchases. Choose Tags and Static Magnitude before calculating FP. This grants no BP. Standard Enemy weaknesses vary in strength while spending the full tier budget. Keep the existing specialist and Independent designs. Continue each older Journey with its recorded generator so pending offers, purchases and decision indices replay unchanged.

Use the [Skill & Build Design Guide](BUILD-DESIGN.md) for player, Enemy and Independent Skills, relationships, Restrictions and Flaws. Apply these naming rules after checking the Build. Keep seed behavior stable within a revision. Use a separate version when replayed choices change. See [Build Review 07](BUILD-REVIEW-07.md) for situational encounters, [Build Review 08](BUILD-REVIEW-08.md) for standard Enemies and [Build Review 09](BUILD-REVIEW-09.md) for starting choices.

All three Journey slots use the same [starting draft](../src/rules/starters.ts). Compare the opener, defensive response, follow-up and reach before compiling purchases. Keep the companion draw rare, and ensure the owner can attack without the companion. Recheck any changes with the [draft audit](../scripts/review09-audit.mjs) and [Basic Foe comparisons](../scripts/review09.mjs).

## Journey Generation and Regeneration

**Approved design.** Generate locally during play. Each new Journey gets its own seed. Within a generator version, the same seed and decisions must reproduce the same world, encounters and rewards offline.

| Event | Generate or change | Preserve |
| --- | --- | --- |
| Begin Journey | Lay out the regions, terrain, connections, towns, landmarks, initial dungeon entrances, residents and visible overworld Enemies. | Keep geography, established locations, names and residents stable throughout this Journey. Use landmarks for orientation and optional stories. Never track landmark visits. |
| Defeat an overworld Enemy | Remove that encounter and free its footprint. | Keep the site clear until a dungeon completion. Leave surviving Enemies and their builds alone. |
| Enter a dungeon from the overworld | Generate a fresh Expedition with floors, routes, goals, gates, Enemies and their builds, loot, traders where applicable and three Downtime Scenes. | Keep the entrance, identity, regional theme and approved local art. Re-entering the same dungeon produces a new visit. |
| Defeat a dungeon Enemy, take treasure or open a path | Record the change for the current Expedition. | Preserve cleared encounters, remaining Enemies, maps, loot, gates, water levels and remaining Downtime across floors, saves and reloads. |
| Complete a dungeon | Secure dungeon combat pay, treasure and found equipment immediately. Once per completed Expedition, replace defeated overworld Enemies with newly generated encounters by the next overworld visit. Positions may change. Progression can also bring new dungeon entrances into the world. | Keep existing routes and destinations usable. The completed Expedition remains intact until departure. |
| Flee combat | Return to the nearest town by four-way map distance from the overworld position, which stays at the entrance during a dungeon visit. Ties favor the last town. Forfeit unbanked Wealth and unsecured finds and reset the victory streak. | No win, Flaw or reward. The overworld Enemy remains available with its original seed. |
| Leave a dungeon | Discard that Expedition on departure. An unfinished departure forfeits the dungeon’s combat pay, treasure and found equipment. A safe exit banks overworld earnings. Apply the existing [exit, Wealth and defeat rules](../AGENTS.md#dungeon-decisions). | Leaving an uncleared dungeon grants no world refresh. Only a clear followed by safe return offers Training and Improvement. |
| Continue, import, Rest or revisit a town | Resume the recorded world. | None of these actions rerolls the world or counts as a dungeon completion. |

Track dungeon visits, dungeon completions and individual combat wins separately. Derive new encounters and entrances from stable identities and the relevant event. Replay each change exactly once, including when saving between completing a goal and leaving. Keep new arrivals visible and avoidable. Check the player’s position, occupied space, town access and return routes before placement.

Apply [Build Review 11](BUILD-REVIEW-11.md) at site creation. Sample the highest five eligible BP investments once per Expedition or overworld refill. Keep the selected package and any [situational Enemy](BUILD-REVIEW-07.md) fixed through changes to equipment, party purchases and Mist. Determine the actual Environmental Zone from the current water level when combat starts. For new Journeys apply [Review 20](BUILD-REVIEW-20.md) to ordinary slots. Check the unrounded average at each midpoint, replace the entire rolled slot, and freeze the group alongside each solo package. Roll once across all floors for at most one optional group. Always keep mandatory guardians, specialists and actual Bosses solo. Earlier generator revisions continue to draw only solo opponents. Every Expedition requires at least one visible guardian victory. A relic or bell can still be protected by a Basic Foe.

[Review 46](EQUIPMENT-DESIGN.md) counts the permanent personal Skills of regular Independents alongside their bodies. Exclude all Equipment, including attached Skills, transferred items, purchased Independent bodies and their personal Skills. Each owned purchase contributes at most once. Shared copies add nothing. Keep the previous calculation for recorded legacy commands.

Review replacement distribution, the frequency of new entrances and long-run map capacity in [Milestone 9](PLAN.md#codex-plan--milestone-9--build-and-run-refinement). A clear need not add an entrance every time.

## Overworld Size Target

**Approved for playtesting.** Generate one connected **384 × 256** terrain map for the first setting. Divide its 98,304 tiles among the [eight regions budgeted for art](ASSETS.md#world-and-locations), with varied shapes and areas. Water and impassable terrain count toward the total. Earlier Journeys retain the [60 × 38 valley](../src/world/region.ts) within the same save format.

At the [approved travel scale](VISUAL-REVIEW.md#batch-07c-v4), each 64-pixel tile spans eight movement steps. A straight, unobstructed crossing at 360 native pixels per second would take about 68 seconds east–west or 46 seconds north–south. Measure actual routes from town to town and from town to the nearest dungeon, time between meaningful choices, return journeys and mobile memory use before settling dimensions. Render nearby terrain in sections. A single RGBA image of the entire world would consume 1.5 GiB.

**First route study.** Run `node scripts/world-scale.mjs` to reproduce the [headless comparison](../scripts/world-scale.mjs). All 64 test maps were distinct, reproduced on replay and connected every destination. Across 1,024 town starts, median walking time to the nearest other town was 10.1 seconds. With one dungeon per region the nearest dungeon took 11.6 seconds at the median and 18.7 at the 90th percentile. A second entrance reduced those times to 8.9 and 14.2 seconds.

These are shortest four-way paths on simplified terrain at constant speed. The two towns per region, rivers, trees and reserved approaches are test fixtures. Final destination counts remain open. Recheck actual movement, collision footprints, exploration and interruptions in the playable build.

**Playable route study** — [Build Review 29](BUILD-REVIEW-29.md) compares one, two and four entrances per region using the actual movement grid. Two per region brought the median nearest-dungeon time to 10.00 seconds and the 90th percentile to 11.18 seconds. The original test build used isolated saves and provisional regional assignments.

**Approved for new Journeys in 0.8.17.** [Build Review 29b](BUILD-REVIEW-29b.md) uses two starting towns, two dungeon entrances, four landmarks and twelve avoidable Enemy sites per region. Every second dungeon completion opens one additional entrance somewhere in the world. Each region gains a third before any gains a fourth. The maximum is 32 entrances. Plan roads around the water, check distances using only finished bridges and reserve an approach from the road for each encounter. The revised median and 90th percentile for dungeon approaches were 8.82 and 10.69 seconds. Check the longer landmark routes in full Journeys.

## How to Generate Content

1. **Give each thing a purpose.** A crossing connects two routes. A town serves the crossing. A dungeon offers a decision. Identify required entrances, exits, services, targets or resources before picking details.
2. **Inherit local character.** Give a region a landscape, a livelihood and a peculiar feature. Carry a recognizable detail into architecture, creatures, vocabulary, colors and sound. Vary how it appears. Leave some places quiet. Explain a striking exception through something the player can see.
3. **Filter before rolling.** Enforce traversal, available assets, actual Tag support, variables, dependencies, budgets and player choices. Among valid candidates, prefer strong local ties, then underused combinations. Break equivalent choices with the seed. Variety never outweighs a failed constraint.
4. **Keep randomness local.** For new generators, derive independent draws from setting and generator revisions, run seed, system, stable entity path and field. Separate layout, encounters, rewards, naming, cosmetics and combat. Opening a menu, revisiting a room or changing vocabulary must never reroll gameplay. Keep results stable across discovery order and reloads.
5. **Validate the assembled result.** Test complete routes and builds. Repair the smallest failing piece with bounded attempts. Fall back to a verified legal piece or omit optional content. If required content still fails, reject that seed with the failing path and constraint. Never silently relax a rule.

## Naming Rules

Use a small vocabulary per setting. Give each word a role, compatible facts and exclusions. Filter using public facts before selecting a phrase. Prefer two strong words for combat, with room for a meaningful third. Place titles can be longer. Preserve recognizable names across menus, maps, logs and saves.

| Kind | How to choose the name | Example |
| --- | --- | --- |
| Starting options | Use stable numbers in draft order. Show the actual Skills when comparing. | Build 1, Build 2, Build 3 |
| Attack | Lead with its Damage type. Let a distinctive Bane shape the second word, otherwise use a compatible attack form. | Frost Snare for [Cold] and [Immobile] |
| Other Skill | Use its effect as the core and a fitting local image as flavor. Distinguish recovery, movement and protection. | Petal Remedy for [Recover], Mirror Stride for [Move] |
| Equipment | Retain the depicted object. Add a cue from its Skill and a maker or origin only when known. | Bellwater Mending Brooch |
| Enemy or Independent Skill | Preserve the visible creature or construct. Add a distinctive trait from a visible Skill if it helps identify this individual. Appearance never assigns Tags. | Lantern Frog, Guardian Lantern Frog with [Defend] |
| Town, region or landmark | Combine a local motif with a real feature. Use a shared root for related places sparingly. | Bellwater, Willowford |
| Dungeon or interior | Name its actual purpose or structure. Draw a modifier from its defining condition, a visible landmark or its location. | The Flooded Belfry of Bellwater |

- **Be honest.** Check bound Tag variables before mentioning a target, Damage type or condition. Never imply an unrolled effect, reveal a secret, or infer a power from a name. Keep exact costs, counts, Restrictions and ordered Tags in the interface. When details are hidden, use the visible form alone.
- **Use Title Case** for names, headings, tabs, commands, short status labels and matching accessible labels. Capitalize the first and last words. Keep internal articles, short prepositions and coordinating conjunctions lowercase, as in **Choose a Bane** and **Restart and Saves**. Preserve MUTTS, AP, BP, canonical Tag spelling, proper names and quoted SRD text. Use sentence case for explanations, logs and full questions.
- **Avoid collisions.** Compare Unicode-normalized names without case, punctuation or spacing. Reserve unique place names per world and generated Skill names within the party. Keep common rules labels such as Defend. Distinguish identical creatures in targeting with a separate marker. Prefer a different word or structure before reusing nearby stems. Never count numbers, punctuation or invented origins as variety.
- **Keep identity stable.** Use stable IDs for new references. Bellwater finalizes names before binding named Flaws. Preserve bindings on replay. Never generate a new name just because the player inspected a Skill. If a future evolution changes a defining trait, show the connection to the previous form.
- **Measure the output.** Target hundreds of thousands of distinct, meaningful names across the setting. [Naming tests](../tests/naming.test.ts) count normalized strings. The sample produced 1,120 base attack names from 70 Tag combinations and 346,290 regionally qualified variants using 768 hypothetical origins. This measures vocabulary capacity. Bellwater uses short forms. Only use an origin in play if the world establishes that link.

## World and Encounter Rules

| Layer | Construction and acceptance checks |
| --- | --- |
| Overworld | Connect settlements, wilderness, landmarks and dungeon entrances as a route graph before drawing tiles. Account for elevation, water and transitions between climates. Give crossings a visible reason. Verify the critical route on the finished map, including every gate and return path required by the run. |
| Wilderness and points of interest | Signal destinations, hazards and detours with silhouettes, tracks, sound or changes in terrain. Give a detour a discoverable payoff. Avoid repeating the same encounter or reward pattern on neighboring routes. |
| Towns | Place towns where people can plausibly travel and work. Connect entrances, full rest and shops by walkable paths. Let local resources influence stock and building materials. Keep required services reachable without a random purchase or rare Skill. |
| NPCs | Assign roles from the [shared character roster](visual/README.md#shared-character-roster) using a separate cosmetic stream. Exclude the player and draw without replacement across both towns. Keep residents for the Journey. Draw traders for the current dungeon from the remaining models. Opening menus, traveling or loading a save cannot reroll a role. |
| Dungeons | Establish entrance, objective and exits first. Vary room roles, branches and loops. Each blocked path must lead to an otherwise inaccessible location. Name its destination and give it a purpose. Test that the player can reach the means of opening the path while the destination remains unreachable by any route. Then verify access and return on the movement grid. Reject or repair any bypass. Keep secrets optional. |
| Encounters | Compose groups around legal actions, Combat Zones and available targets. Validate each Enemy against its creation package and full Flaw budget. Check that the group can act and the objective can resolve. Vary tactics within a silhouette. Never derive powers from artwork. |
| Skills, shops and rewards | Apply the [approved build rules](../AGENTS.md#designer-decisions-for-crawl). Reject impossible triggers, unusable purchases and redundant choices. Keep new Skill Rewards rare. Monsters can arrive as random [Independent] Skill Rewards. Equipment has [Transferable] and [No Improvement]. All [N Uses] Rewards have [No Improvement]. |

**Example region.** A river town casts bells to guide ferries through fog. Its streetlights are Lantern Frogs. A half-submerged bell tower stands upstream. A dry maintenance walkway leads to the Sluice Wheel. Draining the only crossing to Toll Gallery gives access to its treasure. The toll of a bell, brass roof trim and ripples around a frog connect the places without repeating the town name everywhere. Any mechanical hazard still needs a supported rule.

**Before shipping each layer**, replay a fixed seed suite, vary discovery order and inspect outliers. Track unreachable objectives, failed choices, duplicate names, repeated layouts, fallback rates and generation time. Review common and awkward examples by eye, including long names on phones. Keep encounter difficulty, drop rates, run endings and evolution decisions in their planned reviews.
