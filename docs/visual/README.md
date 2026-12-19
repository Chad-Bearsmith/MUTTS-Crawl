# MUTTS Crawl Visual Standard

![The eight official battle sprites at native resolution](source-grid-128/characters.png)

**The eight Source Grid 128 sprites are the official style and quality baseline for every visual asset in MUTTS Crawl.** Use this exact reconstruction for comparisons, including new regions, settings, palettes and variants. The designer approved the sprites as references. Keep them in documentation and obtain separate approval before integrating artwork.

**DO NOT USE older assets.** The [retirement record](retired-do-not-use/README.md) supersedes all earlier art approvals.

## Reference Files

- [Native sheet](source-grid-128/characters.png) and [individual frames](source-grid-128/frames/) — Four columns by two rows. Each 128×128 frame has a ground anchor at (64, 126). The eight figures are 100–105 pixels tall. Use this range to judge comparable human figures while allowing different silhouettes and creature sizes.
- [Frame measurements](source-grid-128/characters.json) — Cell positions, visible bounds and anchor. Compare complete cells at 1× and the same integer enlargement, with transparent margins intact.
- Preserve the eyes, mouths, costume details and individual expressions in these exact native frames. Always start comparisons from the approved frames.
- [Sampling record](source-grid-128/source-map.json) — Each entry records the original grid boundaries X and Y. Each proof pair indexes one opaque frame pixel and its source pixel in row-major order, starting at zero. The frame width is 128 and the illustration width is 1774.

## Environmental Standard

The designer selected these four complete fields as the standard for environments. Only the empty 680×540 images listed in the [manifest](approved/environments/SHA256SUMS) are references. The [review record](../VISUAL-REVIEW.md#environmental-standard) traces them to their original exports. They remain outside the build.

| Reference | What to carry forward |
| --- | --- |
| [Riverside Plaza C4](approved/environments/riverside-plaza-C4.png) | The tree’s cast shadow joins the waterfront to the paving. Match the fine plum seams and selective highlights to the character outlines. |
| [Windmill Hills H9](approved/environments/windmill-hills-H9.png) | Frame distant landmarks with nearby foliage. Keep bright grain behind the hedge and break up grass with irregular worn earth. |
| [Flooded Belfry F3](approved/environments/flooded-belfry-F3.png) | Repeat the arch shapes in the reflections. Keep the cool terrace distinct from the water behind the rear row. |
| [Sunken Kiln K3](approved/environments/sunken-kiln-K3.png) | Let the furnace and channel light the same surfaces. Keep the brightest fire above the rear silhouettes. |

Compose the entire battlefield as a single scene. Reconstruct one native grid across the whole image. Give each location its own palette and materials. Reserve clear footing across all five Zones, test all eight reference sprites in the same positions, then check six and eight occupants in each Zone. Keep cast, portraits, interface and Zone guides separate. Apply the same treatment of light, depth and edges to other environments at their own native sizes.

[Ember Foundry E7](approved/fields-06c-v3/ember-foundry-E7.png) is approved for the outdoor glassworks. Use the fired brick courtyard from [06c v3](../VISUAL-REVIEW.md#batch-06c-v3). The four style references above remain unchanged.

[Batch 06c v5](../VISUAL-REVIEW.md#batch-06c-v5) approved [Ferry Crossing W17](approved/fields-06c-v5/bellwater-causeway-W17.png) with lake blue leather and [Autumn Weir W18](approved/fields-06c-v5/bellwater-causeway-W18.png) with maple red leather. Keep each field paired with its [palette](approved/fields-06c-v5/colors.json) and matching leather texture. The [panel comparison](approved/fields-06c-v5/Panels.png) shows W17 on the left and W18 on the right.

## Location Lighting and Palettes

Portraits follow the [active panel theme](../ASSETS.md#headshot-standard). Use the local accent and both backing shades in every view, including travel, combat and overlays. Keep the source crop, brass corners and red Enemy cue intact. Windmill Hills uses Mill Town green. [08i v2](../VISUAL-REVIEW.md#batch-08i-v2) sets the approved geometry and backing. Apply the [color rules](../ASSETS.md#interface-colors) across screens. [08i v3](../VISUAL-REVIEW.md#batch-08i-v3) sets the approved accents and service headers, superseding earlier examples where they differ.

**Match assets within a location under the same lighting conditions.** Use one approved scene as the color reference for that place. Start each new asset from that reference, even when another room or the last revision supplies the layout. For a new location, establish its reference with the first approved scene. Other locations can have different daylight, materials, weather and moods.

1. **Compare directly.** Name the location, reference and lighting conditions in the batch. Show the reference beside the new work at native size. Compare recurring wood, stone, plaster, vegetation, textiles and metal in equivalent light. Check the direction of light, shadow color, contrast and highlights at 2×.
2. **Keep light sources local.** Let window light fall across the room and keep the strongest warmth near lamps, hearths or other visible sources. Preserve the local material colors in shade. Where weather, time of day, depth or a different light source changes the scene, show the reason for the change in the comparison.
3. **Check the transition.** Switch between adjoining views with the same character. Inspect tiles, props, location sprites, interiors, battlefields and the local interface together where relevant. Preserve the original colors of reusable sprites and portraits. Check silhouettes, footing and readable controls against the actual scene.
4. **Check for drift.** Compare representative material samples and shadow areas. Whole-image averages can flag a cast, but sky, water, walls and foliage occupy different areas in each view. Judge the materials side by side. No global saturation range or filter applies. For a lighting-only pass preserve the native grid, drawing, composition, silhouettes and anchors.

### Approved Town Daylight

[08g v1](../VISUAL-REVIEW.md#batch-08g-v1) replaces the earlier lighting of all eight rooms. Use the unoccupied 680×540 files below. The [960×540 frames](approved/daylight-08g-v1/frames/) show the lighting with the cast and panels in place. Earlier room studies document layout, characters and interactions only.

| Location reference | Rest and Party | Market | Fusion | Personal Flaws |
| --- | --- | --- | --- | --- |
| [Bellwater · Bell Steps](approved/bellwater-08a-v3/Bell-Steps.png) | [Inn](approved/daylight-08g-v1/art/Bellwater-Rest.png) | [Counter](approved/daylight-08g-v1/art/Bellwater-Market.png) | [Curtains](approved/daylight-08g-v1/art/Bellwater-Fusion.png) | [Apothecary](approved/daylight-08g-v1/art/Bellwater-Flaws.png) |
| [Mill Town · Mill Yard](approved/mill-town-08b-v3/Mill-Yard.png) | [Loft](approved/daylight-08g-v1/art/Mill-Rest.png) | [Open Floor](approved/daylight-08g-v1/art/Mill-Market.png) | [Green Oak](approved/daylight-08g-v1/art/Mill-Fusion.png) | [Apothecary](approved/daylight-08g-v1/art/Mill-Flaws.png) |

Bellwater uses pale stone, weathered wood and indigo cloth. Mill Town uses oak, russet roof tiles and green accents. Check the shaded floor behind the player in both places. Compare brass against the surrounding wood and the fireplace against the cooler stone.

The [measurements](approved/daylight-08g-v1/source/measures.json) record mean RGB, mean HSV saturation (%) and the percentage of pixels with red ≥ 250 and blue < 150. Use `town` and `corrected` for the approved backgrounds. The [material samples](approved/daylight-08g-v1/source/materials.json) give native rectangles as `[x, y, width, height]` and mean RGB in `after`. Match the material when geometry changes. Verify the [approved files](approved/daylight-08g-v1/SHA256SUMS).

## Town Entrances

Use [Bell Steps](approved/bellwater-08a-v3/Bell-Steps.png) as the approved Bellwater entrance. The [arrival view](approved/bellwater-08a-v3/03-C.png) places Rowan on the near landing at (211, 489). Check the size of doorways, steps and nearby objects against the unchanged 128×128 stance. Open Party in the local inn.

Keep the player in the same place throughout each town visit. All full town screens use the same right-facing 128×128 sprite with the foot anchor (64, 126) at (211, 489) in the 680×540 scene. Preserve the shadow and place shopkeepers to the right. Party retains its condensed layout. Check the doorways, woodwork and floor shadows in each new room against the entrance at 1× and 2×.

Use [Mill Yard · A3 Weathered](approved/mill-town-08b-v3/Mill-Yard.png) for the mill town. Keep the [arrival framing](approved/mill-town-08b-v3/03-Weathered.png) and the same (211, 489) anchor as Bell Steps. Use the town’s generated name. Ambervale is the seed 133 example. Only [these two files](approved/mill-town-08b-v3/SHA256SUMS) are covered by this entrance approval. Leave the foreground open and keep the larger tile and paving shapes.

Reserve [Market Lane](approved/market-lane-08a-v5/Market-Lane.png) for a future location. Only the corrected daylight version is approved. The [arrival frame](approved/market-lane-08a-v5/02-L.png) shows the intended lighting and scale. Its Bellwater label belongs to the review example. Verify both files against the [approved hashes](approved/market-lane-08a-v5/SHA256SUMS).

### Interior Scale

Compose each new room as a complete scene. Check the camera, floor lines, actor placement and lighting together before refining details. Include furniture when it helps identify the location or its purpose. If a prop repeatedly fights the room’s perspective, first try omitting it. If the composition still fails, start a new scene instead of rebuilding furniture piece by piece.

Use the [08g v1 Rest rooms](#rest-and-party) for interior proportions. Compare Town for camera, local materials and character placement. Its doorways recede uphill or across a courtyard. Measure at 1× inside the 680×540 scene, beside the 280×540 panel. The 128×128 sprite cell includes air. Use a standing human of 100–105 visible pixels for comparison. Rowan is 101 px tall with eyes about 82 px above his feet.

| Feature | Native pixels | Measurement |
| --- | ---: | --- |
| Door opening | 114–124 | Threshold to underside of the arch at center |
| Door pull | 55–65 | Threshold to center of the ring |
| Sales counter | 62–68 | Floor to front edge of top |
| Workbench or side table | 52–60 | Floor to front edge of top |
| Stool | 30–38 | Floor to seat |
| Large book | 45–60 | Width across the cover |
| Scenic window | 50–60 | Floor to top of sill |
| Standard window | 60–70 | Floor to top of sill |
| Raised window above furniture | 70–80 | Floor to top of sill |

Use the floor directly below the feature at the same depth and horizontal position. Estimate a hidden wall base from nearby visible joints and label the estimate. Allow for a stroke or two at a painted edge. Keep window functions distinct. Compare full rooms and floor-aligned crops with the player fixed at (211, 489) and the merchant or artisan at (346, 492). Correct the drawing at native size. Keep finished rooms, actors, portraits and interface pixels at their original scale.

### Rest and Party

Use the full [Bellwater inn](approved/daylight-08g-v1/art/Bellwater-Rest.png) or [Mill Town loft](approved/daylight-08g-v1/art/Mill-Rest.png) for Rest. For Party draw 276 rows at native size from y=264 in [Bellwater](approved/daylight-08g-v1/frames/Bellwater-Party.png) or y=230 in [Mill Town](approved/daylight-08g-v1/frames/Mill-Party.png), including six behind the lower panel. Opening Party never triggers Rest. Back returns to the screen that opened Party.

### Markets

Use the [Bellwater counter](approved/daylight-08g-v1/frames/Bellwater-Market.png) and [Mill Town open floor](approved/daylight-08g-v1/frames/Mill-Market.png). The [v5 shopkeepers](approved/interiors-08d-v5/keepers.json) demonstrate placement. Stage the [assigned merchant](#shared-character-roster) in the room and use the player portrait in the header. Prices, Uses and ownership come from the Journey. Keep the sample states and artwork switch out of gameplay.

### Fusion Workshops

Preserve [Bellwater’s blue curtains and right pennant](approved/daylight-08g-v1/frames/Bellwater-Fusion.png).

Keep [Mill Town’s Green Oak press](approved/daylight-08g-v1/frames/Mill-Fusion.png), painted frame and base, brass fittings, open floor and lower workbench. The lower bench remains a local exception to the interior scale target.

Use the [08e v7](../VISUAL-REVIEW.md#batch-08e-v7) layouts. Stage the [assigned artisan](#shared-character-roster) as in the [original examples](approved/fusion-08e-v7/artisans.json) and use the player portrait in the header. In [Skill Pairing](approved/fusion-08e-v7/frames/31-Mill-Pair.png), show both Skills and let the player inspect Tags before choosing. Show the [costs and losses](approved/fusion-08e-v7/frames/39-Mill-Lost-Marks.png) before confirming. Use Journey data for names, purchases, quotes and Upgrades. Omit review controls and example data. Verify the [approved files](approved/fusion-08e-v7/SHA256SUMS).

### Personal Flaws

Use the [08g Bellwater](approved/daylight-08g-v1/frames/Bellwater-Flaws.png) and [Mill Town](approved/daylight-08g-v1/frames/Mill-Flaws.png) apothecaries. Stage the [assigned herbalist](#shared-character-roster) as in the [08f examples](approved/flaws-08f-v1/source/herbalists.json) and use the player portrait in the header. The [08f frames](approved/flaws-08f-v1/SHA256SUMS) preserve the decisions and layout. Their earlier lighting is superseded.

List personal Flaws only. Exclude Flaws that fund Independent Skills. Show the affected Skill to distinguish similar entries and allow [Tag inspection](approved/flaws-08f-v1/frames/03-Bellwater-Tag.png). Show the change in Flaw Points and Static Magnitude when [weakening](approved/flaws-08f-v1/frames/05-Bellwater-Weaken.png) is legal. Show the cost before confirming removal with [Wealth](approved/flaws-08f-v1/frames/11-Bellwater-Remove.png) or a [Relief Reward](approved/flaws-08f-v1/frames/14-Bellwater-Reward.png). Default to Cancel. Use current Journey values. This service does not trigger Rest.

## Combat Interface Standard

Use [04a v11 A · Fine Brass](../VISUAL-REVIEW.md#interface-04a-v11) for the targeting corners and B1 Brass panel. The [four combat views](approved/interface-04a-v11/scenes/) show the scene palettes at 960×540. Keep the [target corners](approved/interface-04a-v11/checks/Target-Corners-A.png) separate from the sprites and battlefield. These files are references for the rebuild.

Use [Batch 05](approved/combat-05/SHA256SUMS) for movement. The [decision](../VISUAL-REVIEW.md#batch-05-v1) excludes all combat symbols, icons and visual effects. Keep the original mixed 05 package out of the reference library.

The [04b v1 views](approved/interface-04b-v1/) are the approved interaction references for crowded Zones, choosing a target, and Reactions before and after resolution. See the [review record](../VISUAL-REVIEW.md#interface-04b-v1) for the exact scope.

Use the [approved 04b v3 views](approved/interface-04b-v3/) for the current layout, Battle Log and Skill and Tag details. Keep Battle Log in the side panel header and Move and End Turn below Use. The target card opens the target list. See the [review record](../VISUAL-REVIEW.md#interface-04b-v3).

### Character Creation

Use [Gallery A](approved/interface-04d/Gallery.png) without the fixed-appearance reminder. Show clickable Health and Stamina totals on [Rolled Builds](approved/interface-04d-v5/Rolled-Builds.png) and [Begin Journey](approved/interface-04d-v6/Riverside.png). Use the [Party status and Wealth strip](approved/interface-04e-v1/12-Solo.png) with eight pixels of trim on either side. The old AP preview is superseded.

### Party and Skill Management

Use [04e v1](approved/interface-04e-v1/SHA256SUMS) for [Party](approved/interface-04e-v1/01-Party.png), [Independent Skills](approved/interface-04e-v1/02-Independent.png), [Flaws](approved/interface-04e-v1/03-Flaws.png) and [equipment](approved/interface-04e-v1/07-Equipment.png). In town use the [08g v1 inn](#rest-and-party) with the local palette, including when entering Party directly. Use the regional battlefield on the overworld and the dungeon battlefield in a dungeon. The earlier outdoor town previews are superseded. See the [approval record](../VISUAL-REVIEW.md#batch-04e-v1).

### Save Menus

Prefer menus on the right with the selected character on the left. Keep the main title menu centered. New Journey opens the gallery and name entry. Continue opens a Journey picker and resumes the selected state directly. Manage Saves handles only Export, Import and Delete. Use the [22 approved 04f screens](approved/interface-04f-v3/SHA256SUMS). Use [04f v4](approved/interface-04f-v4/SHA256SUMS) for the initial title selection and direct routes. The intermediate prompts are retired. [Navigation review](../VISUAL-REVIEW.md#batch-04f-v4)

## Title Screen and Launcher

Use [The Crossing · 04c v5](approved/interface-04c-v5/1-New-Journey-1x.png) for the title screen. Open directly on the four choices under the full-size wordmark, with New Journey selected. The [approved reference files](approved/interface-04c-v5/SHA256SUMS) include the scene, wordmark and all four menu selections. Keep these outside the build during the asset rebuild. [Review record](../VISUAL-REVIEW.md#interface-04c-v5)

Use the [approved 48×48 Full Title master](approved/launcher-01/B-Full-Title.png) for both PWA install exports. Preserve the reviewed 192×192 file and use nearest-neighbor sampling at pixel centers for 512×512. [Launcher approval](../VISUAL-REVIEW.md#launcher-study-01)

Use [01 · Golden M](approved/favicon-01/01-Golden-M.png) for the 16×16 browser favicon. Keep `public/favicon.png` identical to this native drawing. [Favicon approval](../VISUAL-REVIEW.md#favicon-study-01)

## Approved Character Sprites

[Direct Sheet D v1](approved/sheet-d/characters.png) contains eight approved character sprites. Use the [frame data](approved/sheet-d/characters.json) and [headshots](approved/sheet-d/headshots.png) for the playable rebuild. D02, D06 and D08 include the approved mouth corrections. Keep the study atlas for historical verification only. [Approval record](../VISUAL-REVIEW.md#direct-sheet-d--approved-character-sprites-v1) · [File hashes](approved/sheet-d/SHA256SUMS)

The [six approved 04d sheets](approved/players-04d-v1/SHA256SUMS) complete the initial 64 designs. P01–P08 refer to the Source Grid, P09–P16 to the revised Direct Sheet D, and P17–P64 to 04d-A through 04d-F. Each of the latter folders has a `frames.json` with the stable review IDs, source cells, anchor, visible bounds and portrait origins. The P number carries no mechanical meaning. Use the native stance for map and combat. [Approval record](../VISUAL-REVIEW.md#batch-04d-v1)

### Shared Character Roster

All **72** approved designs are eligible at creation and for NPC roles. The first eight retain their original keys, followed by D01–D08 and P17–P64. The [seven initial town entries](approved/shared-08-v1/characters.json) reuse the approved stances and direct headshots. [Ledger Holder v2](approved/ledger-08-v2/characters.json) completes the town sheet. Source names identify the reviewed artwork. They have no effect on occupation, location, Skills or equipment.

| Gallery keys | Original study | Sheet cells |
| --- | --- | --- |
| P65–P66 | [Market](approved/interiors-08d-v5/keepers.json) | 1, 2 |
| P67–P68 | [Fusion](approved/fusion-08e-v7/artisans.json) | 5, 6 |
| P69–P70 | [Personal Flaws](approved/flaws-08f-v1/source/herbalists.json) | 3, 7 |
| P71 | [Brass scales](approved/shared-08-v1/P71.png) and [portrait](approved/shared-08-v1/P71-Portrait.png) | 4 |
| P72 | [Ledger Holder v2](approved/ledger-08-v2/Ledger-08.png) and [portrait](approved/ledger-08-v2/Portrait-08.png) | 8 |

Use the [Journey’s assignments](../../src/journey/characters.ts) with each location’s own background and panel. The service frames illustrate staging. Mirror the assigned 128×128 stance at (346, 492) to face the player. Use the current player’s 64×64 crop in the Wealth header. Keep the approved player position. Show every approved model in Gallery A and its random choice. Use the [approved smile correction](../VISUAL-REVIEW.md#ledger-holder-v2) for P72.

## Approved Creature Sprites

[C01–C08](approved/enemy-study-01/roster/stances.png) and [C09–C16](approved/enemy-study-01/studies/stances.png) are the 16 original Enemy Study 01 bases. Use the [frame index](approved/enemy-study-01/creatures.json) for stable IDs, direct headshot crops and flight offsets. Each sheet starts at file number 01. The lift is already present in the frames. [Approval record](../VISUAL-REVIEW.md#enemy-workflow-study-01) · [File hashes](approved/enemy-study-01/SHA256SUMS)

The [six approved Creature Study 02 v1 bases](approved/creature-study-02/stances.png) use a 3×2 atlas. Preserve the original IDs C17, C18 and C20–C23 in the [frame index](approved/creature-study-02/creatures.json). The [headshots](approved/creature-study-02/headshots.png) follow the same order. Never use the original mixed sheets containing C19 Tea Spirit. [Approval record](../VISUAL-REVIEW.md#creature-study-02-v1) · [File hashes](approved/creature-study-02/SHA256SUMS)

[C24 Tidehouse Snail v2](approved/tidehouse-snail-v2/creatures.json) has a separate [stance](approved/tidehouse-snail-v2/24-tidehouse-snail.png) and [direct portrait](approved/tidehouse-snail-v2/24-tidehouse-snail-portrait.png). These replace both v1 files. [Approval record](../VISUAL-REVIEW.md#c24-tidehouse-snail-v2) · [File hashes](approved/tidehouse-snail-v2/SHA256SUMS)

[Batch 06a v1](approved/cast-06a-v1/creatures.json) pairs [stances](approved/cast-06a-v1/stances.png) and [headshots](approved/cast-06a-v1/headshots.png) in two rows. Read A1, B1, B2 then B3, A4, B4. Both carp drawings use C25 and already include a 14-pixel lift. Never use A2, A3 or previews containing them. [Approval record](../VISUAL-REVIEW.md#batch-06a-v1) · [File hashes](approved/cast-06a-v1/SHA256SUMS)

## Character Sprite Workflow

Use **Direct Sheet D** for human character studies. Generate complete figures together on a transparent 4×2 sheet using only the [original eight](source-grid-128/characters.png) as visual input. Keep the [prompt](direct-sheet-d.txt) and replace the subject descriptions. Review silhouettes and hands at 1×, then inspect eyes, mouths, grips, cloth and outlines at 3×. The [offline reconstruction tools](../../scripts/sprites/README.md) recover 128×128 frames from the larger source. Test creature proportions separately.

**Retire Native Assembly completely, including recolors.** Do not splice heads, limbs, clothing or props, or reuse its color selection and palette code. Leave the approved base intact. A replacement recolor method needs its own review. Compare every pixel against the base, verify identical alpha and unchanged colors outside the intended material, and inspect the selected area for missed pixels and lost shading. Keep the original anchor and portrait crop.

[Batch 06b v4](../VISUAL-REVIEW.md#batch-06b-v4) tests an [offline material mask workflow](../../scripts/sprites/README.md#palette-pilot--06b). [Batch 06b v5](../VISUAL-REVIEW.md#batch-06b-v5) repeats the test on Reed Fox, Scarab, Rootling and Snow Owl. The [designer closed the pilot](../VISUAL-REVIEW.md#batch-06b-decision) without approving any recolors. Prioritize unique base designs. Use original colors for each approved drawing. Keep the method available only for separately reviewed exceptions.

## Applying the Standard

| Asset | What to compare with the eight sprites |
| --- | --- |
| Players, NPCs, Enemies and Independent Skills | Grounded poses, distinctive silhouettes, dark plum contours, grouped shadows and restrained highlights. Use roughly 3½–4 heads for comparable human proportions. Check hands, feet, prop contact and readable expressions. |
| Portraits and map characters | Take a direct 64×64 portrait crop from each stance. Reuse the unscaled 128×128 frame on the map. Check the face, identifying details and foot placement. |
| Tiles, props, towns, dungeons, locations and battlefields | Match the light direction, material edges and contrast of the figures. Give regions distinct palettes. Place the reference sprites over scenes during review to check scale and visibility, especially in crowded Zones. |
| Interface, icons and launcher art | Use clear contours, readable planes and selective accents at native size. Keep Skill names and ordered Tags as text. Keep the Full Title launcher separate from the tab favicon. |
| Animation and effects | Keep pixel density, silhouette and anchors stable across frames. Check that movement and highlights leave expressions, targets and controls readable. |

Use the [native canvas for each asset type](../ASSETS.md#native-pixel-canvases). Include the official sprites alongside each batch during review. Record source and enlarged inspection, gameplay-size comparisons, and package checks separately in the [review log](../VISUAL-REVIEW.md). Mark untested stages explicitly.
