# MUTTS Crawl · Asset Coverage Audit

**Decision for the first playable Journey.** The approved drawings cover the current cast, both towns, both dungeons and all seven battlefields. Start with a generated dungeon floor using the approved art. Test the blocked route, camera bounds and return trip before connecting the rest of the Journey. Four small interface studies still need review. No new character, creature or battlefield batch is necessary to start.

This is a pre-integration audit. Gameplay and GitHub Pages remain untouched. [Coverage matrix](visual/coverage/coverage.csv) · [Drawings and crops](visual/coverage/drawings.csv) · [File inventory](visual/coverage/files.csv) · [Review sources](visual/coverage/review-inputs.csv) · [Probe results](visual/coverage/journey.json)

## What is ready

| Check | Result | Interpretation |
| --- | --- | --- |
| Approved folders | 787 entries in 52 manifests, all present and matching | The inventory also lists 11 Source Grid files. Many entries are references, source code or earlier lighting studies. Never ship the folder wholesale. |
| Shared roster | 72 distinct models, all 72 identities and town assignments round-tripped through a fresh save | All 72 appeared in both resident and dungeon trader roles. No player was recast as an NPC. No wardrobe or separate map sprite is needed. |
| Creature art | 24 bases and five drawn variations | All 15 current cast records have artwork. Twelve additional approved bases have no assigned pool. |
| Portraits | 101 distinct 128×128 stances and 101 distinct 64×64 crops | 93 standalone portraits matched their stance crops byte for byte. The first eight use the agreed crop origins. No resampling. |
| Travel | Eight 256×256 location sprites, four connected bank references and a 160 px tree atlas | Use the approved placements and water approach treatments. The four landmarks have optional stories and no visit record. |
| Towns | Two entrances and eight daylight services | Use Rest, Market, Fusion and Personal Flaws for each town. Keep corrected Market Lane in reserve. |
| Combat | Seven 680×540 battlefields and seven adaptive themes | 1,536 assignments reproduced the approved distribution across 256 valleys. The 16 saved example sets also matched coordinates and field IDs. |
| Audio | Six loops, three short musical cues and six Pulse effects | All 15 stereo PCM masters passed integrity and format checks. The four 10c lengths match the approved timings. |
| UI and states | 41 groups mapped to 26 Journey actions, 19 combat inputs, 13 panels and four places | 21 groups can be connected, 15 need reconciliation, four need visual review and one needs a rules-to-controls trace. These are priorities, not playable pass rates. |

## Do these first

### 1. Test one procedural floor before porting the viewer

The [current generator](../src/dungeon/layout.ts) creates a dry route around every flooded link. On all 1,049 sampled floors every room centre and an interaction cell for every site could be reached before draining. This tests geometry only, ignoring mobile enemies, keys and conditions on using objects. The wheel and key were always reachable. No floor gained a room or interactable destination from draining.

The [approved navigation demonstration](visual/approved/belfry-09b-v1/source/navigation.js) tries to isolate a treasure room afterwards. Its unchanged `galleryPlan` helper rejected **696 of 1,049** generated floors. The 353 accepted cases passed the helper’s geometry test only. They still need collision tests with actors, piers and 25×13 feet.

| Treatment | Floors | Helper accepted | Helper rejected | Beyond preview surface | First rejection, first visit |
| --- | ---: | ---: | ---: | ---: | --- |
| Flooded Belfry | 400 | 143 | 257 | 316 | Seed 1, floor 1 |
| Moonlit Belfry | 127 | 41 | 86 | 91 | Seed 3, floor 1 |
| Sunken Kiln | 522 | 169 | 353 | 401 | Seed 0, floor 1 |

The final count column is a separate, overlapping risk. At least one room centre on **808 floors** would put part of the 680×540 view outside the fixed preview surface. The test projects each centre using the approved camera and surface offsets. This is a bounds calculation, not a screenshot of a running game. Edge positions may expose more. The largest 4160×2304 surface alone needs about 36.6 MiB of RGBA memory.

- Create the exclusive destination while building the layout. Keep its prerequisite accessible. Preserve a dry start, reachable objective and return route. Test on the actual 8 px grid before and after opening and after save/reload.
- Use the approved 09b and 09c rooms, props, depth, wall endings and changed states. Use the later water treatment across normal, moonlit and Kiln scenes. Render enough world-aligned terrain around the camera without scaling, repeated seams or hard-coded preview bounds.
- Cover all 11 generated site kinds plus the unlocked Town Lift. The [mapping](visual/coverage/journey.json) names the prop stems. Include every object state, a seeded trader, key, doors and stairs, valve, chests, secrets, bell, relic and seal. Keep indicators, four-way movement and Space for interaction and dismissal.

### 2. Preserve exact inputs and isolate the presentation layer

Verified 257 selected exports against their review hashes. These include 76 UI Revision 2 files. Of the selected inputs, 22 have identical files in the approved folders or the three indexed project helpers. Most others are previews and checks. A blank repository match in the [source table](visual/coverage/review-inputs.csv) is not proof of missing artwork.

- **Recover from the review packages before a clean build.** Two 140×270 leather textures are only in the checked exports. Use `Batch-06c-v6/source/inputs/Riverside-Plaza-leather.png` and `Ember-Foundry-leather.png`. The other five textures match local originals. Preserve the title type study, gameplay bitmap type and 07c v4 terrain, grove, channels and footprint sources. The saved terrain excerpts depend on additional modules and review inputs. Do not make a release depend on the downloads folder.
- **Reconstruct live controls from the references.** Preserve UI Revision 2 padding, 08i v3 colors and the reviewed player header. Use 64×64 portraits in 72×72 compact frames or 80×80 details, with compact art at x=702. The seven jewel and portrait color pairs are recorded alongside the stage IDs. Keep AP, Reaction, danger and brass colors independent of place. Test generated names and symbols against the bitmap glyphs. The engine accepts names up to 20 characters, including characters beyond the review font.
- **Resolve revisions explicitly.** [08g daylight](visual/approved/daylight-08g-v1/SHA256SUMS) supersedes older room lighting. Keep the service decision layouts and recast residents. In town the player stays at (211,489) and the resident at (346,492). Party uses the local Rest scene in town, the regional field outdoors and the matching field underground. No old walkers, icon sheets, combat symbols, projectile effects, idle warping or recolor passes.
- **Correct the scale contract.** [pixels.ts](../src/pixels.ts) already defines the 960×540 screen, 680×540 stage, 280 px panel and 136 px Zones. Its 16 px tile, 32 px walker and 480×270 location constants do not describe the reviewed map and town assets. Keep four directions, 64 px terrain, 8 px steps and 128 px figures. Test foot-based depth, movement focus, water edges and rejected taps on generated maps.

### 3. Resolve casting and evolution without reviving retired assets

| Engine key or role | Approved art | Action |
| --- | --- | --- |
| Rowan, design-02…08, D01…08, P17…72 | Source Grid, revised Sheet D, 04d, 08 studies and Ledger Holder v2 | Preserve the keys from [characters.ts](../src/journey/characters.ts). Use the saved model ID, not the lowercased family alias. Expand Gallery and Random from the 64-model example. |
| Enemy-only frog and golem | C02 Lantern Frog and C03 Belltower | The sampled Boss selects C03. Keep role selection independent of presentation. |
| Shared courier, gryphon, scarab | C01 + A1/B1, C04 + B2, C06 + B3 | Match Courier to Undead Courier. Preserve both Postmasters. A2 and A3 remain excluded. |
| Shared fox, stump and pip | C05, C07, C08 | Each has one drawing. |
| Independent cog, glim and owl | C17, C18, C20 | Use the recorded lift already present in each frame. |
| Internal teapot / Tea Spirit | C25 porcelain carp A4 and B4 | Two approved appearances for the same role. Never select C19. Do not count two bases or infer a default from file order. |
| Unassigned | C09–C16 and C21–C24 | Keep available for later pool decisions. Example monsters in a mock-up do not assign a pool. |

In the sample, [casting](../src/encounters/cast.ts) and [party generation](../src/journey/goods.ts) requested palette 1 or 2 on 164 of 264 observed looks, including repeated observations. No alternate palettes are approved. Use original colors and stable drawing IDs, with a cosmetic seed independent of mechanics. Keep both approved alternatives where applicable.

The first evolution step for **seven of ten** eligible base families currently changes only palette. The carp have two drawings but no distinct variant flag. Bellcat, Clock Owl, Star Wisp, Reed Fox, Rootling and Snow Owl each lack a second drawing. Recommend retaining the same drawing and offering the approved name treatment when there is no alternate. Keep BP and Tags independent of that choice. Review the presentation before adopting a new behavior. Additional drawn forms can wait for full production.

### 4. Review the remaining interface states together

| Study | Existing reference | What needs to be shown |
| --- | --- | --- |
| In-game Journey Menu | 04f settings and 09d dungeon menu | Pause from town, world and battle. Show return, relevant controls, save status and safe return to title. |
| Bestiary | 04e list and detail styling | Encountered form names only, empty state, a long list and storage failure. No Enemy build data, discovery tracking or rewards. |
| Combat decisions | 04b combat and Tag details, 08h progression, 09d Critical | Critical Success and Failure, resolution order, held or delayed effects, target changes and Health first. Keep AP decisions out of Downtime. |
| Battle outcome and return | 09d Defeat, Consequence, Death confirmation and Journey Ended | Apply the outcome language to combat, ordinary victory and post-fight rewards. Show the effect on unbanked Wealth, permanent Death and the separate town Rest. |

These are missing combined views or decision treatments. Reuse approved art. The matrix also flags five combat input types without explicit command literals in the retained [picker](../src/encounters/decisions.ts) — activate, compel, task, reduceDisable and transfer. Establish which actually require input before adding buttons. This audit does not change the rules.

**Privacy check.** The retained [dungeon Scout](../src/dungeon/Field.tsx) passes an Enemy to [RecordSheet](../src/encounters/Info.tsx), which renders the catalog. World, dungeon and combat views also contain tier labels. Replace these paths before enabling play. Preserve visible combat feedback, legal Reaction details and public names only. The Bestiary remains the sole optional record.

### 5. Connect the Journey and verify sound timing

- The current [entry](../index.html) and [build configuration](../vite.config.ts) intentionally omit gameplay and launcher exports. The launcher and favicon source hashes match. Restore the playable entry, offline install and safe update handling in a separate implementation pass. The [retained view](../src/journey/View.tsx) still reads a single slot. New Journey must go directly to creation. Continue chooses a save. Manage Saves handles import, export and deletion.
- Reproduced six scene assignments per seed. C4, H9, E7, F3 and K3 each occurred 256 times. The causeway split 121 W17 Ferry Crossing and 135 W18 Autumn Weir using the four-row rule. Reuse the reviewed movement, command panel, target corners, status bars, list and log. One through eight occupants are examples, never a mechanical cap.
- [World travel](../src/world/travel.ts) still uses the coarse valley, fixed site indices and a cleared list. A new dungeon layout on entry exists. Replacing cleared overworld opponents once per completed Expedition, safe new entrances and persistent world identities still need implementation. Test retreat, clear, return and both sides of a save. The 60×38 valley is a pilot, not validation of the planned 384×256 map.
- Use approved Bellwater, travel, Belfry, Kiln, regular combat and Boss loops. Start combat 1.125 seconds into To Arms. Victory accompanies an ordinary win. Dungeon Clear belongs to the objective completion event. The guardian can fall before the seal is broken. Of 512 sample dungeons, 337 had no Boss. Do not rely on a Boss kill, replay a cue on resume or stack both fanfares for a single completion. Test the separated guardian and seal events.
- The retained [sound helper](../src/sound.ts) still synthesizes placeholder chimes. Connect only the six Pulse cues, keep visual feedback, and test levels, mute and resume. No separate title, Mill Town, defeat or ambient audio master was identified. Reuse or silence can cover them pending review. The broader icon, ambient and regional catalogs belong to [full production](ASSETS.md#approved-minimums). No Skill or combat icons.

## Verification and limits

The [read-only probe](visual/coverage/probe.mjs) used seeds 0–255, three starting choices per seed, current code and one independent first visit to each dungeon per seed. It covered 768 starting builds, 72 fresh identity saves, 694 trader placements, 197 battle starts including 40 Bosses, all five Enemy moods, all three goals and depths 1–3. It checked district and dungeon geometry separately from actual player decisions. All 65 targeted headless tests passed. A union member indicates a possible input type, not proof of a player-facing route.

The [audit procedure](visual/coverage/plan.md) identifies the exact approved files, crop coordinates and hashes. File checks detect known retired copies. They cannot approve unlisted derivatives. The retained UI is dormant. No live browser, device, production memory, audio fatigue or complete playable run is claimed. Reserve integration, full desktop and landscape phone checks, offline replay and release for the next phase.
