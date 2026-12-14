# Procedural Generation and Naming

**Build the facts first. Name what the player can see.** Handcraft words, visual motifs, room pieces, Tags and constraints. Let the seed combine them. Prefer a precise, familiar name over an unusual one that gives the wrong impression.

Bellwater applies these rules to generated Skill names and starting choices. [Setting examples](../src/settingNames.ts) test naming for future content. The world rules below guide [Milestones 5–8](PLAN.md#proposed-milestones). They do not add locations, encounters or drops to the duel.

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
| Dungeons | Establish entrance, objective and exits first. Vary room roles, branches, loops and shortcuts. Present clues to the cost and payoff of a choice before commitment. Put keys or other prerequisites within reach before their locks. Test reachable states after one-way transitions and resource use. Keep secrets optional. |
| Encounters | Compose groups around legal actions, Combat Zones and available targets. Validate each Enemy against its creation package and full Flaw budget. Check that the group can act and the objective can resolve. Vary tactics within a silhouette. Never derive powers from artwork. |
| Skills, shops and rewards | Apply the [approved build rules](../AGENTS.md#designer-decisions-for-crawl). Reject impossible triggers, unusable purchases and redundant choices. Keep new Skill Rewards rare. Monsters can arrive as random [Independent] Skill Rewards. Equipment has [Transferable] and [No Improvement]. All [N Uses] Rewards have [No Improvement]. |

**Example region.** A river town casts bells to guide ferries through fog. Its streetlights are Lantern Frogs. A half-submerged bell tower stands upstream. A flooded stair and a dry maintenance walkway suggest different routes through the belfry. The toll of a bell, brass roof trim and ripples around a frog connect the places without repeating the town name everywhere. Any mechanical hazard still needs a supported rule.

**Before shipping each layer**, replay a fixed seed suite, vary discovery order and inspect outliers. Track unreachable objectives, failed choices, duplicate names, repeated layouts, fallback rates and generation time. Review common and awkward examples by eye, including long names on phones. Keep encounter difficulty, drop rates, run endings and evolution decisions in their planned reviews.
