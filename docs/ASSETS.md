# First Setting Asset Plan

## Permanent visual reference

Use the designer-approved [eight-character sheet](visual/approved-eight.png) as the primary style reference for **all** MUTTS Crawl artwork. See the [visual standard and resolution study](visual/README.md) before starting an asset batch. This direction supersedes any conflicting earlier studies. The sheet lives in documentation and must stay out of the runtime bundle. New assets require designer review before integration.

**Approved production plan.** These minimums apply to the completed first fantasy setting. Use eight regions for budgeting until the world map is defined. Build small playable batches first. The [roadmap](PLAN.md#proposed-milestones) sets the order.

Follow the [battle presentation conventions](VISUAL-REVIEW.md#milestone-45-production-conventions). Use clickable Skill names, ordered text Tags and 16×16 interface icons, the selected 48×48 Twin Flames dungeon entrance for the PWA, and region-specific window palettes. The current duel has one player design, four creature bases with eight appearances, and four combat backgrounds. Bellwater Causeway, Windmill Hills and Ember Foundry are selectable visual settings for the same encounter. The duel remains available for comparison.

## Windmill Hills pilot

One region now has two towns, two dungeon kits, four illustrated landmarks and six combat stages. This is a production test of the pipeline. Final art approval and the other regions remain open.

| Sheet | Native grid and purpose |
| --- | --- |
| `hills.webp`, `village.webp` | Each packs 64 distinct 16×16 cells on an 8×8 grid. Ground, road, river and trees occupy rows 1–4. Each remaining group of four cells builds one landmark or house. |
| `residents.webp` | Eight residents, each with one 4×3 block of 32×32 frames in north, east, south, west order. Residents currently stand at their places of work. |
| `kiln.webp` | 88 cells on the same 8×11 grid and with the same interaction indices as the Belfry. Reuses the key, sluice and other shared symbols. |
| `vistas.webp` | Four 480×270 scenes in one column for Moon Orchard, Lantern Weir, Westwind Mill and Glassmakers’ Arch. |
| `furnace.webp` | One 370×288 stage for the Sunken Kiln. The two towns, hills and foundry routes reuse existing Bellwater scenery. |

The [appearance prototype](../src/world/dress.ts) layers pixels on Rowan’s existing anchors. The broader silhouette uses a wider torso, flared coat and shoulder plates. The 2 silhouettes × 4 hair colors × 4 scarf dyes × 2 trims give 64 combinations with four preset starting points. These share Rowan’s face, hairstyle and movement. They do not count as 64 new bodies.

## Flooded Belfry pilot

The first dungeon kit uses 64 source tiles and 24 alternates on the 8×11 grid in `vault.webp` (3,896 bytes). Each 16×16 cell draws paving, water, a bridge, masonry or a feature. The last three rows vary wet stone, foam and vines. `steps.webp` (1,002 bytes) holds 32×32 Rowan frames in north, east, south and west columns, with standing and two stride rows. Collision uses the tile at Rowan’s feet. Enemies reuse their battle appearance as map markers. The 370×288 stage in `belfry.webp` (173,928 bytes) keeps all five Zones on a level stone floor. See the [review](VISUAL-REVIEW.md#milestone-7-flooded-belfry).

## Journey pilot

Bellwater’s sunset market uses a warm town view, flowering trees and a clear foreground for the party. The left panel uses the 370×288 battlefield footprint. `market.webp` is 230,432 bytes, 426,240 decoded RGBA bytes. `wares.webp` packs sixteen original 16×16 menu, equipment and Reward drawings on a 4×4 grid, 1,190 bytes, 16,384 decoded. See `wares` in [pixels.ts](../src/pixels.ts) for cell order. The existing creature pilot provides persistent appearances, alternate forms and palettes for evolution. No additional creature bases count toward the first setting.

## Encounter pilot

The [cast](../src/encounters/cast.ts) has 12 bases. Bellcat, Courier, Gryphon, Scarab, Reed Fox and Rootling are shared. Lantern Frog and Belltower are Enemy-only, with Belltower reserved for the Boss. Clock Owl, Star Wisp, Tea Spirit and Snow Owl are Independent-only. Postmaster, Ibis Gryphon and Geode Scarab are additional drawings. Each of the 15 drawings has three palettes, giving 45 appearances. Appearance selection follows build construction and never consumes a combat roll.

The encounter sheets use matching 4×3 grids with one transparent spare. The 512×384 stance sheet and 256×192 headshot sheet total 236,010 bytes compressed and 983,040 bytes of raw RGBA before browser copies. Reuse the same cropped image across palettes. See [review passes](VISUAL-REVIEW.md#milestone-5-encounter-pilot).

## Native Pixel Canvases

**Approved combat layout.** Use a 512×288 landscape screen. The battlefield fills the left 370×288 pixels and the right panel uses 142×288 for status, targets, commands and Tags. Show five equal 74×288 Combat Zones at all times. In the reviewed layout, 24 rows above and 16 below leave 74×248 pixels per Zone for formations. The battlefield itself provides the scenery.

**Field Journal playtest.** Use 128×128 sprite cells at double density. Each occupies a 64×64 logical slot. Portrait phones place the same battlefield above the panel.

Use these **fixed source cells** for originals, variants, recolors, animation frames and modular parts. Width and height count square source pixels, including transparent padding. A cell defines an artboard. It never grants reach, sets collision, or forces every character to fill the same space.

| Artwork | Native canvas | Registration and display |
| --- | --- | --- |
| Bane, Boon, equipment, Reward, menu, map marker and HUD icons | 16×16 | One drawing. Render at 16 logical pixels with the same scale as the interface. Keep the surrounding control large enough for touch. |
| Overworld, town, interior and dungeon tiles, props and frame pieces | 16×16 | Align edges to the tile grid. Build larger objects and landmarks from whole cells. Repeat window edges between fixed corners. |
| Map characters, including NPCs | 32×32 | Align all facings and walk frames to the same bottom center. Keep the occupied map tile separate. |
| Battle poses for players, Enemies and Independent Skills | 128×128 | Keep a stable anchor across poses, layers and variants. Record visible bounds separately from the transparent padding. |
| Character and creature portraits | 64×64 | Use the [headshot standard](#headshot-standard) for each portrait, including palette variants. |
| Local impact frames / ambient details | 96×96 / 16×16 | Center individual impacts. Composite larger effects from layers. Procedural particles use the scene grid. |
| Combat background and matching overlays | 370×288 | Align the full-height scene with the five fixed Zones. Keep the side panel separate. |
| Location illustration | 480×270 | 16:9. Protect the subject in narrow layouts and separate the UI. |
| Twin Flames launcher | 48×48 | Favicon is the native master. The 192 and 512 px install files are platform exports. Check the maskable safe area. |

Draw on the native grid. Keep integer coordinates, nearest-neighbor enlargement and hard transparent edges on icons and battle silhouettes. Never smooth an icon, squeeze axes independently, or let a crop cut through visible pixels. Scale both axes uniformly. Prefer integer multiples where the viewport allows. Reposition or layer sprites in crowded Zones without changing their size. A browser or OS may still map a CSS pixel to a fractional device pixel.

Register cell dimensions and atlas indexing in [pixels.ts](../src/pixels.ts). Pack complete cells with lossless artwork, leave unused cells transparent and register every production sheet in [the asset checks](../tests/assets.spec.ts). Review at 1× and enlarged, then check real desktop, 320 px phone, dense phone and crowded layouts. Finally verify the built game offline, launcher masks and scene changes. Record all three passes and request review before publishing replacement art.

### Battle Sprite Review

Compare every design in a complete 128×128 frame, at 1× and at the same integer enlargement. Use a shared baseline and pixel scale. Never trim transparent margins and zoom individual samples to fill the preview. Compare at a common reference size before testing smaller or larger appearances in formation.

Use a shared baseline two source rows above the bottom of the cell. Allow layering in crowded Zones. Select a banner to read the occupant list and use Target to select any participant.

### Headshot Standard

- Compose each 64×64 portrait as a close-up. Let the face occupy most of the cell. Keep a sliver of shoulder, collar or another characteristic feature where it helps identification. Exclude feet, legs, scenery and the full battle pose. For a faceless creature, frame its identifying core.
- Keep the eyes, expression and outline distinct. Preserve facing, scale and eye line across expressions and palette variants. Give modular features the same anchors as the base head. For the Lantern Frog, emphasize its sleepy amber eyes and broad cream chin, with flowers and the bell behind them. Riverbell shares that framing.
- Check the master at 64 px, the HUD at 32 px and the smallest picker at 20 px. Review enlarged pixels for color fringes and clipped features. Compare the portrait directly with the stance on each regional window color.

### Clarity at Gameplay Size

Use broad connected light and shadow areas, a strong contour and a few identifying details in each stance. Reserve fine detail for the portrait. Compose atmospheric backgrounds with quiet staging space and crisp ground lines. Avoid shrinking a busy illustration and sharpening the result to simulate pixel art. Compare poses over every setting at native and phone sizes. Check new icons for a clear silhouette, a light-facing plane and a shaded edge at 16 px. Draw a six-pip face on the die.

## What Counts

- A **base** needs its own readable design. For a creature, change the silhouette and anatomy. For a background, change the composition and landmarks. For a tileset, supply a distinct, usable collection of terrain and connections.
- A **drawn variant** retains its base and changes the visible art, such as a different shell or roof. A **recolor** changes only the palette. Three palettes means the original plus two alternatives. Frames, poses, facings, portraits, crops, scale exports and procedural combinations never add bases.
- Count a shared design once. A recolor cannot qualify as an exclusive design. Select a base first, then a compatible variant and palette. Adding palettes must never increase how often a creature appears.

## Approved Minimums

### Creatures

| Access | Bases | Extra drawn variants | Palettes per form | Total looks |
| --- | ---: | ---: | ---: | ---: |
| Shared by Enemies and Independent Skills | 256 | 64 | 3 | 960 |
| Enemy only | 256 | 64 | 3 | 960 |
| Independent Skill only | 256 | 64 | 3 | 960 |
| **Unique catalog** | **768** | **192** | **3** | **2,880** |

Enemies and Independent Skills each draw from **512 bases and 1,920 looks**. Each has access to the shared pool and its own exclusive pool. Count the shared pool once in the unique catalog. Reserve 32 of the 256 Enemy-only bases for distinctive bosses. No form determines its build, tier or Tags. New monsters during play come through rare random [Independent] Skill Rewards.

For budgeting, each region averages 96 bases, with 32 shared, 32 Enemy-only and 32 Independent-only. Assign each base a home for counting and allow appropriate appearances elsewhere. Plan one extra drawn form for every four bases across each pool. For example, a Lantern Frog with a different shrine roof is a variant. A walking lighthouse with a different body plan merits its own base. Neither implies an evolution rule.

Deliver a battle stance and matching portrait for all 960 drawn forms. Keep still idles. Share movement and impact effects where possible. Draw extra action poses where they improve the read, starting with bosses. Use deliberate palette ramps and preserve distinguishing features in the portrait, menus and battle.

### Players and NPCs

**Use a customizable player with an editable preset catalog.** Offer Choose, Randomize and Customize at the same step. Every preset opens in the editor. Randomize can start from any approved preset and vary any feature. Allow players to keep the parts they like. Keep Rowan available as a recognizable choice.

| Asset | Base minimum | Additional work | Result |
| --- | ---: | --- | --- |
| Player | 4 body silhouettes | 6 curated outfits per body, each with 4 palettes | 24 editable presets, 96 preset looks |
| Customization parts | 12 hairstyles, 8 faces, 12 accessories | 8 skin tones, 8 hair colors, 8 clothing palettes including the preset colors | Test compatibility per body. Exclude combinations from the count |
| NPCs | 64 people | 1 additional drawn outfit per person, 3 palettes per outfit | 128 drawn forms, 384 looks |
| Named NPC portraits | 24 of the 64 people | 2 additional expressions per portrait | 72 expressions including neutral |

Use the same saved appearance choices for battle, portrait and exploration. Align head, hands and feet per pose. Each preset must work in a still stance, attack, Defend, portrait and four-direction walk. Start with three walk frames per direction, including the standing frame. That gives 16 views to check per preset, or 384 before recolors. NPCs need the map views. Combat-capable NPCs also need battle art. Keep cosmetic layers independent of [Transferable] Skills and all mechanical choices.

**Why this approach?** A fixed catalog is faster to author but limits personal identity. A modular editor makes every additional part a compatibility task. Prototype two bodies and four presets first. Restrict incompatible pairings explicitly and test hats against hair, long coats against legs and every frame against the ground line. Store component IDs and palette choices locally. Never render an entire catalog of combinations in advance.

### Icons, Interface and Effects

| Asset | Base minimum | Variations and recolors |
| --- | ---: | --- |
| Bane and Boon indicators | 47 | One per pinned definition. Reuse matching effect art. Use separate indicators for state and text for bound variables |
| Equipment and Reward icons | 64 | 1 drawn alternative each, 2 palettes per form, 256 looks |
| Menu, map and HUD symbols | 48 | 16 per group. Derive focus, disabled and selected states without recoloring the meaning |
| Interface frames | 1 coordinated set | 8 regional treatments. Keep typography, layout, focus and danger cues stable |
| Combat effects | 32 sequences | 10 Damage, 8 support, 6 Reaction and 8 movement or outcome effects. Reuse timing and vary color only when meaningful |
| Ambient effects | 12 loops | 2 treatments per loop, 24 looks across wind, water, embers and other local details |
| App identity | 1 launcher master and 1 wordmark | Generate favicon, install sizes and masks from the master. Check the smallest exports separately |

Use clickable Skill names and ordered bracketed Tags throughout the game. Reserve icons for interface controls, resources and effects. A broader mechanical catalog can require more art. These are coverage floors, never limits. Avoid adding counts across categories that reuse art.

### World and Locations

| Asset | Base minimum | Variations and recolors |
| --- | ---: | --- |
| Overworld tilesets | 8 × 48 source tiles | 16 extra drawn alternates per set, 512 tile drawings |
| Dungeon tilesets | 16 × 64 source tiles | 24 extra drawn alternates per set, 1,408 tile drawings |
| Town and interior tilesets | 8 × 48 source tiles | 16 extra drawn alternates per set, 512 tile drawings |
| Landmarks and map markers | 48 | 1 structural variant each, 96 looks |
| Props and interactables | 128 | 1 alternate or changed state each, 256 drawings |
| Location backgrounds | 32 | 1 alternate lighting or weather treatment each, 64 looks |
| Combat backgrounds | 48 | 2 lighting, weather or foreground treatments each, 144 looks |

Budget eight visually distinct regions to estimate work. Each gets one overworld kit, two dungeon kits, one town kit, four location scenes and six combat stages. Example location subjects are a town entrance, shop, rest site and landmark. Example battle subjects are two wilderness routes, a landmark, two dungeon interiors and a boss arena. Revise the allocation when the world map is decided.

Use 16×16 map tiles with larger objects spanning cells. Include complete edges, inner and outer corners, paths, crossings, doors and terrain transitions as appropriate. A set must cover every supported connection even if that exceeds its target. Generated joins, rotations, lighting filters and palette shifts add zero source tiles. Include walkable boundaries, hazard cues and paired open or closed states where relevant. Test seams, navigation and legibility on generated maps.

Separate scenic location views from playable battle stages. Keep all five Combat Zones readable with clear footing throughout the battlefield. Verify silhouettes against the lightest and darkest parts of each scene. Preserve local identity through geography, architecture, materials and light. Use the same controls in Bellwater’s violet dusk, Windmill Hills’ greens and Ember Foundry’s copper shadows.

## Production Order and Checks

1. **M5 · Encounter pilot.** Reach 12 creature bases in total, including 6 shared, 2 Enemy-only and 4 Independent-only. Include one boss. Test 3 additional drawn forms, 3 palettes per form and 3 combat stages. This means 45 creature looks. Validate groups, target portraits, crowded zones and a 320 px screen.
2. **M6 · Rewards and evolution.** Prototype 16 equipment or Reward icons, two visibly different evolution examples and one rest or shop background. Check names, cosmetic continuity and actual Tags. Do not assume a new evolution mechanic.
3. **M7 · Dungeon pilot.** Finish one dungeon kit with 64 source tiles and 24 alternates. Test generated routes, hazards, exits and combat transitions. Reuse scenery only where the location agrees.
4. **M8 · World pilot.** Complete one region end to end. Include a second dungeon kit, overworld and town kits, 8 NPCs, 4 location backgrounds and 6 battle stages. Test the two-body player prototype before expanding it.
5. **M9–10 · Scale and release.** Expand in batches throughout development. Review actual repetition, gaps, production hours, installed size and peak memory after each batch. Revisit totals before bulk production. Verify full offline play, updates and performance on physical phones before release.

For each batch, write a short regional brief, sketch silhouettes, prepare original art, register stable IDs, then review it in generated scenes. Record family, pool, variant, palette, portrait, footprint, anchor, region and file size. Test appearance persistence across menus and reloads. Keep cosmetic randomness separate from generation and combat. Follow the [generation rules](GENERATION.md) and the [visual checks](VISUAL-REVIEW.md).

Record compressed bytes and decoded texture memory separately. Keep palette masks and small color tables where practical. Load only needed scenes into memory and keep required assets available offline. Divide the measured production time and bytes by approved bases, then project the cost of the remaining catalog before scaling up production.
