# Asset Rebuild · Codex Plan

**Goal.** Restore one complete, visually consistent Journey using individually approved batches. Refine builds and runs in Milestone 9, then expand to the [first setting minimums](ASSETS.md#approved-minimums) in Milestone 10. This plan follows Milestone 8.5. Batch 04d completes the initial 64 characters. Carry forward the [approved bases](ASSETS.md#current-inventory) without redrawing them.

## Approval for Every Batch

Use the [eight official sprites](visual/README.md) for every batch and the [four environmental references](visual/README.md#environmental-standard) for scenery and context checks. Use [B · Full Title](VISUAL-REVIEW.md#launcher-study-01) for the PWA launcher and [01 · Golden M](VISUAL-REVIEW.md#favicon-study-01) for the browser favicon. [All older assets are retired](visual/retired-do-not-use/README.md). Read current game data for names, mechanics and coverage only. Create original artwork and sound.

1. **Define the batch.** Assign a number and revision, list the exact items, views, palettes, intended uses and dependencies. Work outside game imports, public files, caches and deployment. Use isolated previews. A concept review approves direction only.
2. **Check the source.** Compare with the official sprites at 1× and an equal integer enlargement. Inspect silhouettes, eyes, mouths, anatomy, props, shading, transparency, seams and anchors. For audio, check the original recording or synthesis, dynamics and loop points.
3. **Check it in context.** Show a full 960×540 landscape frame and desktop and phone previews at the supported integer scales. For location art, show the [approved local lighting reference](visual/README.md#location-lighting-and-palettes) beside the new work and check shared materials at 1× and 2×. Check transitions with the same actor and the local UI. Use neutral layouts where other art is pending. Stress crowded formations, long text, touch targets, palette contrast, map joins or overlapping sounds as applicable. Label simulations and pending device tests.
4. **Check the deliverables.** Reopen the exported files in isolation. Verify cell sizes, alignment, completeness, palette consistency and lossless visual output. Check animation timing, audio transitions, byte size and decoded memory as applicable. Compare with the reviewed source. Fix defects and repeat affected checks.
5. **Stop for designer review.** Send numbered, inline PNGs at native and enlarged sizes, contextual views, motion clips or playable audio as relevant, plus a download of every proposed file and a short report of all three checks. Include every drawn variant. Recolors are optional exceptions and require separate approval. Record the exact revision, file hashes, decision and exceptions in the [review log](VISUAL-REVIEW.md#asset-rebuild-batches). Only explicitly approved items may enter the game. Silence, approval of the plan and approval of a different batch grant no permission. Resubmit changed items under a new revision.
6. **Integrate approved files only.** Once the playable rebuild begins, register only approved exports and check the actual game against the review previews. Verify layout, controls, persistence, offline loading and updates before release. Record failed or unavailable checks. If a fix changes the artwork or sound, return it for review.

## First Journey

Each row is a work group. Give each submission its own review and revision number, such as `06a v1`. Split large groups by subject and view so individual defects are easy to identify. Finish the pilot review before repeating its approach across the catalog.

| Order | Proposed work | Evidence for review |
| --- | --- | --- |
| 01 · Player pilot | Rowan and design-03. Submit unchanged copies of their 128×128 stances for runtime approval, direct 64×64 portrait crops and the same stances on 64×64 terrain tiles. | Show both complete characters side by side, then faces, foot placement and nearby landmark visibility. Compare the scarf and staff with the heavier cape and round shield. No new variants yet. |
| 02 · Creature pilot | Use [C02 Lantern Frog and C08 Bellcat](VISUAL-REVIEW.md#enemy-workflow-study-01) and [C17 Clock Owl](VISUAL-REVIEW.md#creature-study-02-v1). All three bases and direct crops are approved. Use their original colors. | Check grounded and airborne silhouettes, expressions and identification in both pools. Show the shared form on each side. |
| 03 · First battlefield | [Environmental standard selected](visual/README.md#environmental-standard) · Riverside Plaza C4, Windmill Hills H9, Flooded Belfry F3 and Sunken Kiln K3. Generate each complete scene in one image and reconstruct it on one 680×540 grid. | Show the bare stage, a duel and six and eight occupants in one Zone. Preserve all five Zones, full sprite scale and the 280×540 panel. |
| 04 · Interface | [04a v11 A](VISUAL-REVIEW.md#interface-04a-v11) is the approved combat reference for B1 Brass, the scene palettes and Fine Brass targeting corners. [04b v1](VISUAL-REVIEW.md#interface-04b-v1) is approved for crowded Zones, the occupant list, targeting and Reactions. [04b v3](VISUAL-REVIEW.md#interface-04b-v3) is the approved layout for turn controls, the side panel Battle Log and Skill and Tag details. [04c v5](VISUAL-REVIEW.md#interface-04c-v5) is the approved title screen. Open directly on the main menu beneath the large title in The Crossing. [04d](#batch-04d--character-creation-and-rolled-builds) is approved. [04e v1](VISUAL-REVIEW.md#batch-04e-v1) is approved. [Starting Wealth](VISUAL-REVIEW.md#batch-04d-v6) is approved. The [04f menus](VISUAL-REVIEW.md#batch-04f-v3) are approved. [Direct navigation](VISUAL-REVIEW.md#batch-04f-v4) is approved. | In combat, join the 280×540 panel directly to the field. Keep the numeric Damage Value / Defeat Threshold without a caption. Check AP, long names and keyboard, pointer and touch states. Show clickable Skill names and ordered Tags. No Skill icons. |
| 05 · Combat feedback | [Approved movement](VISUAL-REVIEW.md#batch-05-v1) and the existing combat interface. No combat icons, symbol sheets or visual effects. | Keep still idles. Test timing with multiple actors, reduced motion and pending Reactions. |
| 06 · Cast and stages | Use the [current cast](../src/encounters/cast.ts) in its original colors, including the boss and evolution variants. [06b closed](VISUAL-REVIEW.md#batch-06b-decision). | Cover all 12 Journey bases and three named variants with direct portraits. Check the same cast across locations in [06c](#batch-06c--battlefield-coverage). |
| 07 · Overworld | Windmill Hills terrain and transitions, roads, water, trees, crossings, both towns, both dungeon entrances, four landmarks, Enemy markers and map controls. | Check paths and obstacles on several seeds. Check 64×64 terrain joins and nearby marker visibility with all approved full-size player stances. Keep travel free of overworld environmental interactions. |
| 08 · Settlements and services | Bellwater and the mill town, NPCs, shop and Rest scenes, location art, equipment and Reward symbols, Training, Improvement, fusion, evolution and Flaw management. | Check town identity, prices, selection, scroll states and irreversible choices. Use the existing travel flow. No redundant town walk or travel shortcuts. |
| 09 · Dungeons | Separate kits for Flooded Belfry and Sunken Kiln. Include walls, doors, stairs, exits, hazards, props and changed states, moonlit treatment, journal, Downtime and results. | Check 64×64 terrain joins, exit visibility under overlapping sprites, route clarity, threat visibility, open and closed states, return to town, and Death or Consequence. |
| 10 · Audio and atmosphere | Pair each scene group with a separate audio submission as soon as its pacing is known. Start with one original town loop, one combat loop and a small set of selection, impact and Recovery cues. Cover world, dungeon, boss, transitions and outcomes. | Supply isolated audio and in-context mixes. Test loop boundaries, fatigue, simultaneous cues, phone speakers, mute and visual equivalents. Review restrained ambient loops separately. |

### Batch 04d · Character Creation and Rolled Builds

- [x] Preserve the eight Source Grid references and the eight approved Sheet D models as the first 16. Review numbers P01–P64 are catalog positions only. Preserve original file IDs.
- [x] Prepare six sheets and the three [creation layouts](VISUAL-REVIEW.md#batch-04d-v1) for review. Keep the existing sixteen approvals separate.
- [x] The designer approved all six [04d v1 sheets](visual/approved/players-04d-v1/SHA256SUMS) with their 128×128 stances and direct 64×64 headshots. Reuse each stance on the map.
- [x] Use [Gallery A](visual/approved/interface-04d/Gallery.png) without the appearance reminder and the approved [Rolled Builds](visual/approved/interface-04d-v5/Rolled-Builds.png). Preserve the fixed model choice, random model option, name entry, three builds, clickable Skills and ordered Tags.
- [x] [04d v5](VISUAL-REVIEW.md#batch-04d-v5) approved with the AP strip contained inside the frame. Show Universal Skills on both screens. Preserve selections when inspecting Skills. Verify the full creation flow and replay during the playable rebuild.
- [x] Designer approved [04d v6](VISUAL-REVIEW.md#batch-04d-v6) with the approved Party status and starting Wealth in place of the AP preview.
- [x] The first 64 character bases are approved. Use the [shared roster](visual/README.md#shared-character-roster) for all creation choices.

### Batch 04e · Party and Skill Management

- [x] Inspect the character and each Independent Skill without changing deployment. Show current Damage Value, Defeat Threshold, relevant Universal Skills, owned Skills, Flaws and Improvement marks.
- [x] Keep Skill and Tag inspection separate from resolution. Show ownership, costs and remaining uses. Preview, cancel and confirm a legal town equipment transfer. Leave paid services and progression decisions in Batch 08.
- [x] Check native files, emulated touch, keyboard, desktop, narrow landscape, empty lists and longer lists.
- [x] The designer approved [04e v1](VISUAL-REVIEW.md#batch-04e-v1). Match the battlefield and interface palette to the current town, overworld region or dungeon during the playable rebuild.

### Batch 04f · Settings, Saves and Recovery

- [x] Keep the approved centered title menu. Put the submenus on the right and the selected character on the left. Keep Settings separate from save management.
- [x] Continue opens a Journey picker even with one resumable save. Manage Saves offers only Export, Import and Delete. Check that imports and new Journeys preserve existing records and deletion requires confirmation. Keep updates gated on a safe save.
- [x] Check native frames, emulated landscape phone and desktop interactions, sample replay and package integrity. Keep the preview isolated.
- [x] The designer approved the [04f menus](VISUAL-REVIEW.md#batch-04f-v3). Retire the intermediate New Journey and Resume screens.
- [x] The designer approved [04f v4](VISUAL-REVIEW.md#batch-04f-v4). New Journey opens the gallery. Begin Journey creates the first record. Continue resumes the selected save at the saved location or unresolved decision.

### Batch 05 · Combat Feedback

- [x] Reuse the 04b turn and Reaction examples. Show Attack, Defend, Damage, Recovery, movement and outcomes without changing targeting, available decisions or timing rules.
- [x] Keep idle poses still and actions local. Check reduced motion, crowded Zones, each battlefield and mobile scaling. Replaying a cue must never resolve an event twice.
- [x] Retire the first symbol sheet and combat effects. Show Bane and Boon names, bound variables and Magnitudes in text. Remove combat symbols and effects from future production targets.
- [x] Record [designer approval with exclusions](VISUAL-REVIEW.md#batch-05-v1) and verify the movement-only preview.

### Batch 06 · Cast and Stages

- [x] Match eleven approved bases to the live roster. Carry C01–C08, C17, C18 and C20 forward, including the C03 boss.
- [x] Prepare [06a v1](VISUAL-REVIEW.md#batch-06a-v1) with two choices each for Postmaster, Ibis Gryphon, Geode Scarab and a new airborne teapot design. Keep C19 retired.
- [x] Record [06a approval](VISUAL-REVIEW.md#batch-06a-v1) for A1, B1, B2, B3, A4 and B4 with direct headshots. Retire A2 and A3. Assign C25 to the porcelain carp. All 12 Journey bases and three named variants now have approved drawings.
- [x] Prepare [06b v1](VISUAL-REVIEW.md#batch-06b-v1) with a material mask per drawing, two proposed palettes each for Lantern Frog, Bellcat, Clock Owl and the caped Postmaster, matching headshots and four battlefield comparisons.
- [x] Correct all four material maps in [06b v2](VISUAL-REVIEW.md#batch-06b-v2), isolate protected and editable colors and test against the previous failures. Supersede v1 for review.
- [x] Recheck both palettes of every drawing in [06b v3](VISUAL-REVIEW.md#batch-06b-v3). Trace separated folds, eyelids, plumage and lining, then test every corrected pixel against its previous assignment.
- [x] Separate the neck, knot and uniform, finish the scarf behind the bell and distinguish gray feather shadows in [06b v4](VISUAL-REVIEW.md#batch-06b-v4). Include a close-up of every small patch and every flagged gray sample.
- [x] Repeat the workflow on four different approved creatures in [06b v5](VISUAL-REVIEW.md#batch-06b-v5). Keep first traces for comparison and test both options on every corrected map.
- [x] Close [06b](VISUAL-REVIEW.md#batch-06b-decision) without adopting the 16 proposed recolors. Retain the offline studies for reference. No remaining color review blocks the Journey.

### Batch 06c · Battlefield Coverage

- [x] Propose [06c v1 assignments](VISUAL-REVIEW.md#batch-06c-v1) for the [four overworld encounters](../src/world/region.ts) and [two dungeon settings](../src/dungeon/expedition.ts). Keep Bellwater Causeway W1 and Ember Foundry E1 separate from the four reference fields until reviewed.
- [x] Show the same approved cast in the original colors with direct portraits, the B1 interface and each location’s palette. Check a duel and six and eight occupants in one Zone. Keep these mock-ups isolated for designer review.
- [x] Reconstruct Bellwater Causeway W9 and Ember Foundry E5 with the original centered grid. Compare [06c v2](VISUAL-REVIEW.md#batch-06c-v2) with all four reference fields at fixed sprite scale.
- [x] Restore a view across the river at Bellwater and lay the Foundry courtyard in fired brick. Compare [06c v3](VISUAL-REVIEW.md#batch-06c-v3) with v2 at the same character positions. Preserve the [approved Ember Foundry E7](visual/approved/fields-06c-v3/ember-foundry-E7.png) in documentation only.
- [x] Start Bellwater Causeway afresh with [three independent studies](VISUAL-REVIEW.md#batch-06c-v4). Use the same cast and panel to compare them.
- [x] Drop C · Keepers’ Lights W19. Apply separate [B1 palettes](VISUAL-REVIEW.md#batch-06c-v5) to A · Ferry Crossing W17 and B · Autumn Weir W18.
- [x] Preserve both [approved fields and their adaptable UI](visual/approved/fields-06c-v5/SHA256SUMS) in documentation for the playable rebuild.
- [x] Check [06c v6](VISUAL-REVIEW.md#batch-06c-v6) across the existing locations and one to eight occupants per Zone. Keep the single Causeway encounter. Choose its appearance from the valley layout.
- [x] Keep battlefield selection tied to the existing location and valley layout. Only the art and matching palette vary.
- [x] Preserve the [approved 06c v6 formations](visual/approved/formations-06c-v6/SHA256SUMS), including crowded target selection.
- [ ] Verify the approved battlefield assignments and formations in play at the playable checkpoint.

### Batch 07 · Overworld

**Goal.** Make Windmill Hills legible at native resolution using the existing routes and full player stances. Keep new assets isolated during review.

- [x] [07a v1](VISUAL-REVIEW.md#batch-07a-v1) tests meadow, connected roads, riverbanks, water, a timber crossing, four trees and a draft side panel. Check camera shifts, joins, landscape scaling, foliage overlap and all 64 player designs.
- [x] [07a v2](VISUAL-REVIEW.md#batch-07a-v2) compares 128, 192 and 256 px tree canvases against the same characters and routes, including a test of visibility behind a large canopy.
- [x] Drop mixed sizes and fading. [07a v3](VISUAL-REVIEW.md#batch-07a-v3) compares one uniform size per map at 128, 160 and 192 px using the same four tree designs. Check the paths and character visibility before choosing a size.
- [x] Use B’s uniform 160×160 trees in [07a v4](VISUAL-REVIEW.md#batch-07a-v4). Check the entire road centerline in both directions, keep tree positions fixed during travel and verify connectivity after moving any blocked cells.
- [x] Preserve the [approved B trees and refined roadside placement](visual/approved/roadside-07a-v4/SHA256SUMS) for the playable rebuild. Keep every tree opaque.
- [x] Preserve the [approved Windmill Hills terrain, side panel and route map](visual/approved/windmill-hills-07a-v4/SHA256SUMS) as shown in the refined 07a v4 views.
- [x] Prepare [07b v1](VISUAL-REVIEW.md#batch-07b-v1) for Bellwater, the mill town, Flooded Belfry, Sunken Kiln and the four landmarks. Check markers near characters, crossings and edges.
- [x] Compare current and larger sizes with original and simplified drawings for Bellwater, Flooded Belfry and Moon Orchard in [07b v2](VISUAL-REVIEW.md#batch-07b-v2).
- [x] Retain B’s scale and detail. Compare contour adjustments with full redraws alongside the approved trees and characters in [07b v3](VISUAL-REVIEW.md#batch-07b-v3).
- [x] Use the selected B2 treatment for the five remaining drawings. Compare all eight in [07b v4](VISUAL-REVIEW.md#batch-07b-v4) on the same terrain and alongside the approved trees and characters.
- [x] Revise the kiln, weir, arch and two mills in [07b v5](VISUAL-REVIEW.md#batch-07b-v5). Compare the ferry landing, millrace, flooded causeway and river gate separately from the sprite revisions.
- [x] Preserve the [eight approved locations and four waterway treatments](visual/approved/locations-07b-v5/SHA256SUMS). Keep the ferry landing, millrace, flooded causeway and river gate connected to water.
- [x] Prepare [07c v1](VISUAL-REVIEW.md#batch-07c-v1) for review with Enemy sprites, map symbols, travel controls, inspection, recorded visits and cleared encounters on two generated maps.
- [x] Revise [07c v2](VISUAL-REVIEW.md#batch-07c-v2) to hide Enemy builds, align interactions with the artwork, test slower continuous scrolling and sort objects by depth.
- [x] Preserve the [approved 07c travel references](visual/approved/travel-07c-v2/SHA256SUMS) and optional landmark stories. Retire all visit tracking, including [automatic discovery](VISUAL-REVIEW.md#batch-07c-v3).
- [x] Approve [07c v4 four-way movement](VISUAL-REVIEW.md#batch-07c-v4) on the 8×8 overworld grid with revised collision footprints. Preserve the [four-way view](visual/approved/travel-07c-v4/SHA256SUMS).
- [ ] At the playable checkpoint, connect four-way input, tapped paths and Journey replay to the same 8×8 grid. Verify the 25×13 foot area, bridge and arch clearance, cleared Enemy positions and optional landmark stories across generated maps.
- [ ] At the playable checkpoint, reconnect Party to [04e](VISUAL-REVIEW.md#batch-04e-v1) and Menu to the in-game pause menu. Replace the preview shortcuts and recheck routes, collisions and state transitions.

### Batch 08 · Settlements and Services

**Goal.** Give each town a recognizable entrance and make recovery, trade and Skill decisions clear without adding a town walk or travel shortcuts.

- [x] Prepare [08a v1](VISUAL-REVIEW.md#batch-08a-v1) for Bellwater with the arrival scene, right-hand menu, Rest and Party flow, and read-only examples for paid services.
- [x] Prepare [08a v2](VISUAL-REVIEW.md#batch-08a-v2) at native 680×540. Compare Bellwater and Riverside Plaza with the same Rowan, menu and camera scale.
- [x] Compare the unchanged [Waterfront candidate](VISUAL-REVIEW.md#batch-08a-f1) against all seven approved fields with 06c v6 formations. The designer dropped Waterfront. Retain Riverside Plaza at Bellwater.
- [x] Prepare [08a v3](VISUAL-REVIEW.md#batch-08a-v3) with three street-level town compositions, the same stance and the retained service menu.
- [x] Preserve [08a v3 C · Bell Steps](visual/approved/bellwater-08a-v3/SHA256SUMS) as the approved Bellwater town entrance with Rowan and the right-hand menu as shown.
- [x] Reserve [08a v5 Market Lane](visual/approved/market-lane-08a-v5/SHA256SUMS) with approved daylight for a future location. Leave it unassigned.
- [x] Prepare [08b v1 · Mill Town](VISUAL-REVIEW.md#batch-08b-v1) with the approved watermill as the architectural reference and the generated name and stock from town 1.
- [x] Preserve [08b v3 · Mill Yard A3 Weathered](visual/approved/mill-town-08b-v3/SHA256SUMS) for Mill Town. Keep the other entrances out of the rebuild.
- [x] Prepare [08c v1 · Rest and Party](VISUAL-REVIEW.md#batch-08c-v1) with both approved arrivals. Check free recovery, repeated Rest, retained Improvement marks, Party inspection and return navigation.
- [x] Preserve [08c v2 · local inns](visual/approved/inns-08c-v2/SHA256SUMS) for Rest and Party. Use the regional battlefield on the overworld and the current dungeon battlefield in dungeons. Keep the comparison controls and exit boundaries out of gameplay.
- [x] Prepare [08d v1 · Markets](VISUAL-REVIEW.md#batch-08d-v1) with a shopkeeper and Market in each town. Check prices, remaining Uses, ownership after transfers and confirmed or canceled trades.
- [x] Prepare [08d v2](VISUAL-REVIEW.md#batch-08d-v2) with the Bellwater shopkeeper’s smile, consistent player placement and comparisons of both towns at 1× and 2×.
- [x] Prepare [08d v3](VISUAL-REVIEW.md#batch-08d-v3) with four interior redraws and a comparison switch in Rest, Market and Party. Retain both Town entrances and the full-view player position.
- [x] Prepare [08d v4](VISUAL-REVIEW.md#batch-08d-v4) with lighter outlines in local wood and stone colors, finer floor seams and a switch to compare with v3.
- [x] Prepare [08d v5](VISUAL-REVIEW.md#batch-08d-v5) with narrower contours on the native grid and direct comparisons with v4 and both Town entrances.
- [x] Preserve [08d v5](visual/approved/interiors-08d-v5/SHA256SUMS) for shopkeepers, portraits, equipment, trade and Party framing. Use [08g v1](visual/README.md#approved-town-daylight) for the current room backgrounds.
- [x] Prepare [08e v1](VISUAL-REVIEW.md#batch-08e-v1) with two Fusion workshops, artisan and portrait studies, ordinary and Independent Skill Fusion, explicit losses, confirmation and optional Upgrades.
- [x] Establish [interior scale](visual/README.md#interior-scale) from 08d v5 Rest and the official standing player. Compare [08d v6 Markets and 08e v2 Fusion](VISUAL-REVIEW.md#town-scale-08d-v6-and-08e-v2) with both Town and Rest references.
- [x] Carry forward the accepted scale and replace all four room proposals with [08d v7 Markets and 08e v3 workshops](VISUAL-REVIEW.md#town-interiors-08d-v7-and-08e-v3) from fresh drawings.
- [x] Review all four rooms. Withhold approval and study [Bellwater Market 08d v8](VISUAL-REVIEW.md#batch-08d-v8) against the local inn, the shopkeeper’s flask and all eight stances.
- [x] Remove the Market rug and reduce the goods on both back walls. Compare the changes at 2×.
- [x] Keep the open floor and compare the fuller shelves with v8 and v9.
- [x] Restore the right corner post and verify that the rest of the room matches v10.
- [x] Record [Bellwater Market 08d v11](VISUAL-REVIEW.md#batch-08d-v11) as approved and preserve the native room and reference frame.
- [x] Rebuild Mill Town Market from its local inn and compare the two shops, the eight standing sprites and the occupied floor.
- [x] Correct the [v12 counter](VISUAL-REVIEW.md#batch-08d-v12) perspective and check the contact shadows, right corner post and floor.
- [x] Set aside [v13](VISUAL-REVIEW.md#batch-08d-v13) and compare two angles using the v12 counter.
- [x] Set aside both [v14 counter angles](VISUAL-REVIEW.md#batch-08d-v14) and compare the open floor against v12.
- [x] Preserve [Mill Town Market 08d v15](VISUAL-REVIEW.md#batch-08d-v15) with the approved open floor.
- [x] Compose the Bellwater bindery as a complete room and compare it with the approved town, inn and Market.
- [x] Preserve [Bellwater Fusion 08e v4, Study 02](VISUAL-REVIEW.md#batch-08e-v4) with the approved curtains.
- [x] Compare three complete [Mill Town Fusion workshops](VISUAL-REVIEW.md#batch-08e-v5) against the local rooms and approved Bellwater bindery.
- [x] Preserve [Mill Town Fusion 08e v6, Green Oak](VISUAL-REVIEW.md#batch-08e-v6) with its original bench.
- [x] Restage the two proposed artisans and Fusion decisions in both approved rooms in [08e v7](VISUAL-REVIEW.md#batch-08e-v7).
- [x] Preserve [both approved artisans, their direct headshots and the ordinary and Independent Skill Fusion screens](visual/approved/fusion-08e-v7/SHA256SUMS) from 08e v7.
- [x] Prepare [08f v1](VISUAL-REVIEW.md#batch-08f-v1) for both towns with personal Flaw selection, Tag inspection, cost and confirmation screens.
- [x] Preserve the [approved 08f v1 herbalists, portraits and personal Flaw decisions](visual/approved/flaws-08f-v1/SHA256SUMS). Use [08g v1](visual/README.md#approved-town-daylight) for both apothecary backgrounds.
- [x] Compare all eight service interiors to their own town entrances in [08g v1](VISUAL-REVIEW.md#batch-08g-v1). Measure saturation and inspect shared stone, wood, shadows and localized light at 1× and 2×.
- [x] Preserve the [eight approved 08g v1 backgrounds and their context frames](visual/approved/daylight-08g-v1/SHA256SUMS). Use the location’s own approved scene for subsequent lighting and palette checks.
- [x] Share [72 approved character models](visual/README.md#shared-character-roster) across creation, town services and dungeon merchants. Exclude the player’s model and verify replay. Use [Ledger Holder v2](VISUAL-REVIEW.md#ledger-holder-v2) for P72.
- [ ] Check the expanded Gallery, random selection, service portraits and both sides of the town scenes in the playable rebuild.

### Batch 08h · Training, Skill Improvement, Evolution and Rewards

- [x] Verify the approved P72 files and include the Ledger Holder in the shared character roster.
- [x] Trace Training and Skill Improvement after a cleared dungeon, plus Evolution and Rewards at their existing triggers.
- [x] Check [08h v1](VISUAL-REVIEW.md#batch-08h-v1) with real Journey examples, Tag inspection, decisions and confirmations. Compare native and integer-scaled views on desktop and emulated landscape phones.
- [x] Preserve the [approved 08h v1 screens](visual/approved/progression-08h-v1/SHA256SUMS) separately from the game.

### Batch 08i · Portrait Frames

**Goal.** Keep a clear 64×64 headshot in every compact and detail frame, with one crop per form.

- [x] Apply the [agreed frame geometry](ASSETS.md#headshot-standard) to the isolated rebuild views. Preserve the approved art and original review sets.
- [x] Repeat the [placement review](VISUAL-REVIEW.md#batch-08i-v1) across all 315 native references. Verify crops, trim, dialog coverage and integer rendering.
- [x] Bind portrait frames and backings to the [active interface palette](VISUAL-REVIEW.md#batch-08i-v2). Verify material colors separately from source crops and placement.
- [x] Record designer approval of [08i v2](VISUAL-REVIEW.md#batch-08i-v2). Keep the review out of the Milestone 8.5 build and off Pages.
- [x] Check [08i v3](VISUAL-REVIEW.md#batch-08i-v3) across seven themes, both service palettes and all 72 player models. Verify adaptive decorations and fixed status indicators independently.
- [x] Record approval of [08i v3](VISUAL-REVIEW.md#batch-08i-v3) for all seven panel themes and player portraits in service headers. Integration remains part of the playable rebuild.

### Batch 09a · Flooded Belfry Exploration

**Goal.** Check whether the approved Belfry lighting and character scale carry into exploration and whether the player can distinguish the exit, objects, Enemies and flooded entrance.

- [x] Prepare [09a v1](VISUAL-REVIEW.md#batch-09a-v1) as a separate offline study of one generated moonlit floor. Use the approved F3 battlefield for lighting and 08i v3 for the player header and controls.
- [x] Compare the six rooms, object states, route before and after drainage, and overlapping sprites at native resolution. Check the files and desktop and emulated phone views.
- [x] Revise the [09a v2](VISUAL-REVIEW.md#batch-09a-v2) floor, lighting, crossing and object artwork. Compare the open chest with its closed state and check every pillar and window before and after drainage.
- [x] Check [09a v3](VISUAL-REVIEW.md#batch-09a-v3) wall ends, depth ordering, solid footprints, four-way movement on the 8 × 8 grid and keyboard focus. Verify Toll Gallery is inaccessible until drainage, including by tap.
- [x] Record designer approval of [09a v3](VISUAL-REVIEW.md#batch-09a-v3). Preserve the reviewed files for the playable rebuild. Keep the study out of the game and off Pages.

### Batch 09b · Flooded Belfry Stairs and Goals

**Goal.** Review ordinary Belfry lighting and the remaining objects across multiple generated floors. Keep the approved 09a movement, depth and contact rules.

- [x] Prepare [09b v1](VISUAL-REVIEW.md#batch-09b-v1) with a two-floor relic hunt and a guardian seal. Show the traders, secret, locked and open stairs, return travel and completed goals.
- [x] Check the art against F3 and 09a v3, verify access before and after drainage, then test input, scale and state changes offline.
- [x] Record designer approval of 09b v1 and preserve its references outside the build.

### Batch 09c · Sunken Kiln Exploration

**Goal.** Make the Kiln recognizable from its K3 furnace, basalt, quenching channels and local light. Preserve the 09a and 09b travel and interaction standards.

- [x] Prepare [09c v1](VISUAL-REVIEW.md#batch-09c-v1) with Kiln terrain, structures, object states, residents, Enemies and adaptive panel.
- [x] Compare the native art with K3, test access and interactions across four floors, and verify desktop, emulated phone and offline exports.
- [x] Record approval of 09c v1 and preserve the reviewed files. Full Journal, Downtime, return and defeat screens remain in Batch 09.

### Batch 09 · Dungeon Water and Space

**Goal.** Carry the native ripple shapes under the Kiln spouts out across the water. Preserve the local light in each dungeon and eliminate visible seams. Support Space for interaction and dismissal across all three studies.

- [x] Compare [open water and edges](VISUAL-REVIEW.md#batch-09-water-v1) in both locations at 1× and 2×.
- [x] Test movement, drainage, keyboard focus, interaction results and offline exports.
- [x] Record designer approval of the revised water and preserve the source for both locations.

### Batch 09d · Expedition Screens

**Goal.** Review the Journal, Downtime, physical return to town and Death or Consequence in both dungeon palettes with approved water and controls. Keep the review outside the game and off Pages.

- [x] Show explored floors, goals, Downtime and Wealth at risk without exposing hidden information. Check individual Downtime decisions, rolls and scene limits.
- [x] Compare retreat, successful return, Consequence and confirmed Death against the Journey engine. Verify keyboard, touch and [offline exports](VISUAL-REVIEW.md#batch-09d-v2).
- [x] Remove ineffective Downtime choices. Keep the Bestiary separate from the Expedition Journal and retire all other optional records.
- [x] Record designer approval of [09d v2](VISUAL-REVIEW.md#batch-09d-v2) and preserve the [reviewed references](visual/approved/expedition-09d-v2/SHA256SUMS). This completes the dungeon review.

### Batch 10a · Audio Pilot

**Pilot approved.** Use the [two music loops](VISUAL-REVIEW.md#batch-10a-v1) and [six Pulse effects](VISUAL-REVIEW.md#batch-10a-v2) as references when expanding to the overworld, dungeons, Bosses, transitions and outcomes.

- [x] Compose original Bellwater and combat loops. Create Selection, Confirm, Back, Impact, Defend and Recovery cues.
- [x] Verify repeated playback, joins, overlapping sounds, mute and visible cue labels. Check the isolated files and the mix against approved scenes.
- [x] Submit the listening room, short scene mix, isolated tracks, sources and checks for review.
- [x] Preserve both approved music masters. Rework the six effects in two retro JRPG styles and compare each against v1 and the same musical passages.
- [x] Archive B · Pulse for all six cues and verify the approved files against the review package.

### Batch 10b · Overworld and Dungeon Music

**Goal.** Write one overworld theme and distinct loops for Flooded Belfry and Sunken Kiln. Carry the approved 10a melodic and instrumental vocabulary across the three settings.

- [x] Compose and render original scores. Check level, phrase variation and the join of each loop.
- [x] Compare with the approved tracks and Pulse cues in an isolated listening room. Check desktop and simulated phone playback.
- [x] Rebuild and verify the exported masters. Submit the [full tracks, short scene preview and sources](VISUAL-REVIEW.md#batch-10b-v1) for review.
- [x] Record approval of all three 10b v1 themes. Keep the batch outside the game and off Pages.
- [x] Record [UI Revision 2](VISUAL-REVIEW.md#ui-consistency-v2) as the approved layout for future previews and the playable rebuild.

### Batch 10c · Boss Music and Musical Transitions

**Goal.** Give Boss fights their own looping theme. Audition one short entry into either battle theme and separate musical endings for battle victory and dungeon completion.

- [x] Write four original pieces in the 10a and 10b musical style. Match their levels and check the loop and cue releases.
- [x] Audition both battle entries and both endings against the approved music. Check Pulse effects and the player with UI Revision 2 stills.
- [x] Reproduce the masters and verify the [19-file v1 submission](VISUAL-REVIEW.md#batch-10c-v1).
- [x] Record approval of [all four 10c v1 masters](visual/approved/music-10c-v1/SHA256SUMS) and their reviewed transitions. Reserve them for the playable rebuild.

## Playable Checkpoint and Expansion

- [x] Complete the [Asset Coverage Audit](ASSET-COVERAGE.md). The [41-row matrix](visual/coverage/coverage.csv) connects approved evidence to Journey state and identifies remaining work.
- [x] [Phase 1](PLAYABLE-PHASE-1.md) · Test generated dungeon geometry and view bounds first. Reproduce the first-visit failures on seeds 0, 1 and 3 and test the corrected layout across seeds on the final movement grid.
- [ ] Secure the verified review inputs, including both missing local leather files. Reconcile stable drawing IDs, evolution and original colors. Keep Enemy sheets private.
- [ ] Review the Journey Menu, Bestiary, remaining combat decisions and outcomes as one interface study. Resolve which advanced rules need controls before adding them.
- [ ] Check audio fatigue and mix balance on physical speakers and headphones during playtesting.
- [x] Implement [Journey regeneration](GENERATION.md#journey-generation-and-regeneration). Replay a wilderness victory, incomplete retreat, dungeon clear, safe exit and second visit. Check that only the clear replaces defeated overworld Enemies, exactly once. Save and reload on both sides of the clear. Test new entrances and harder encounters across repeated clears without moving established sites or blocking travel.
- [x] Apply the blocked-path rule on generated dungeon floors. Test access to prerequisites, isolation of each destination and return travel across seeds using the final movement and collision rules. Recheck first keyboard input in the running game.

- [ ] Remove the placeholder three-palette assumptions in [encounter casting](../src/encounters/cast.ts) and [party appearance and evolution](../src/journey/goods.ts) when connecting approved forms. Verify that creation, encounters and evolution work with original colors alone.
- [ ] Bind the [audited assets](visual/coverage/drawings.csv) to Journey identities, cast, locations, UI states and sound events in the playable rebuild. No unapproved fallbacks. Keep Milestone 8.5 and the last Pages playtest untouched while preparing isolated studies.
- [ ] In the subsequent playable build, test creation → town → exploration → combat → dungeon exit → town services, plus defeat, save and resume, on desktop and landscape phones. Check both dungeons, all seven battlefield treatments, crowded Zones and offline replay. Run type, headless, build and browser checks. Publish a verified playable build on main and Pages, then collect playtest feedback before [Milestone 9](PLAN.md#codex-plan--milestone-9--build-and-run-refinement).
- [ ] After review of the Milestone 9 playtest, begin [Milestone 10](PLAN.md#codex-plan--milestone-10--full-asset-production). Expand by region and asset family, carrying approved pilot items forward once. Start with up to four actor forms, 8–16 symbols or related tiles, one scene, or a few related cues per submission. Show complete tilesets on generated maps as well. Adjust batch size using review feedback, production time and memory measurements.
- [ ] Track approved bases, drawn variants and outstanding views separately against [all minimums](ASSETS.md#approved-minimums). Budget eight regions provisionally. Carry the 64 initial bases and eight added designs forward once in the shared roster. Continue the remaining character drawings and 768 creature bases across the three creature pools. Complete the additional drawn appearances, matching portraits, 32 tilesets, 32 location scenes, 48 combat stages, props, landmarks, UI, effects and sound coverage. Preserve regional variety. Finish the first setting before adding another.
