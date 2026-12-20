# First Setting Asset Plan

## Permanent visual reference

Use the [official native sprite sheet](visual/source-grid-128/characters.png) as the style and quality baseline for **all** MUTTS Crawl artwork. Read the [visual standard](visual/README.md) before starting a batch. Compare every asset category and variant against these eight exact reconstructions at its intended display size. This approval supersedes earlier conversions and studies. Keep the references out of the runtime bundle. New artwork requires designer review before integration.

**Unique designs come first.** Use each drawing in its original colors. [Batch 06b](VISUAL-REVIEW.md#batch-06b-decision) closed without approving any recolors. No asset needs alternate colors to meet its production target. Reserve exceptions for a specific purpose and review each separately. Keep regional interface palettes, lighting, weather and meaningful control states.

**[Location lighting and palettes](visual/README.md#location-lighting-and-palettes).** Keep assets for the same place consistent in the same light. Compare new work directly with the approved local scene and show any intentional changes in lighting. Each location can have its own palette.

**Approved production targets.** The minimums below apply to the completed first fantasy setting. Budget for eight regions until the world map is defined. Follow the [batch plan and approval process](ASSET-REBUILD.md) for the rebuild.

## Current inventory

**[Environmental standard](visual/README.md#environmental-standard)** · Riverside Plaza C4, Windmill Hills H9, Flooded Belfry F3 and Sunken Kiln K3 are the four reference scenes. Keep the unmodified fields in documentation for art and interface comparisons. Production approval is separate.

**[Personal Flaws · 08f v1](visual/README.md#personal-flaws)** adds two approved herbalists with direct headshots and 19 decision screens per town.

**[Town daylight · 08g v1](visual/README.md#approved-town-daylight)** covers all eight Bellwater and Mill Town service backgrounds. These corrections replace earlier lighting and add no new designs to the production totals.

**[Progression · 08h v1](VISUAL-REVIEW.md#batch-08h-v1)** covers Training, Skill Improvement, Evolution and Reward selection. Use the [headshot standard](#headshot-standard) for all portrait headers.

**[Direct Sheet D v1](visual/approved/sheet-d/characters.json)** adds eight approved character bases with direct headshots. Count each base once. The [approval record](VISUAL-REVIEW.md#direct-sheet-d--approved-character-sprites-v1) specifies the final revisions. Integration is pending the playable rebuild.

**[Batch 04d v1](VISUAL-REVIEW.md#batch-04d-v1)** completes the first 64 character bases. All [48 new poses and headshots](visual/approved/players-04d-v1/SHA256SUMS) are approved. Review additional drawn appearances separately.

**[Shared character roster](visual/README.md#shared-character-roster)** · 72 approved designs for players and NPCs. The eight additions include two shopkeepers, two artisans, two herbalists, the man carrying brass scales and the Ledger Holder. Count each drawing once regardless of who uses it.

**[Enemy Study 01](visual/approved/enemy-study-01/creatures.json)** adds 16 approved creature bases toward the 768 total. Count each once, including shared forms. [Approval](VISUAL-REVIEW.md#enemy-workflow-study-01) covers the original C01–C16. Pool assignments for new concepts and in-game integration remain pending.

**[Creature Study 02](visual/approved/creature-study-02/creatures.json)** adds six approved bases plus [C24 Tidehouse Snail v2](visual/approved/tidehouse-snail-v2/creatures.json), bringing the pre-06a total to 23 bases. Clock Owl, Star Wisp and Snow Owl are airborne Independent Skills. Candle Sexton, Thistle Hare, Kiln Newt and Tidehouse Snail await pool assignments. The rejected Tea Spirit drawing remains excluded.

**[Batch 06a](VISUAL-REVIEW.md#batch-06a-v1)** brings the catalog to **24 of 768 bases and 5 of 192 drawn variants**. The [six approved drawings](visual/approved/cast-06a-v1/creatures.json) include two Postmasters, one Ibis Gryphon, one Geode Scarab and two porcelain carp. The carp share one new base, C25, with one extra drawn form. Count both Postmasters as variants of C01. No additional palettes have been approved.

**DO NOT USE any older assets.** See the [retirement record](visual/retired-do-not-use/README.md). All 18 former game sheets are retired, including the interface and inventory icons, poses, headshots, walkers, terrain, locations and battlefields. These count toward none of the production targets below. Do not resize, recolor or ship the retired assets. Historical reviews and prototype counts describe previous builds only.

Milestone 8.5 has no playable client or substitute artwork. Keep even the launcher exports out of its build. Keep the permanent reference in documentation. Review every new asset batch with the designer before integration.

## Native Pixel Canvases

**Approved target** — Use landscape only, 480×270 logical units with a 960×540 framebuffer. Show the 340×270 field alongside the 140×270 panel. Each of the five Combat Zones is 68×270 logical units or 136×540 framebuffer pixels. Center the whole window at an integer multiple of the framebuffer. Keep a constant 64×64 logical slot for each battle sprite. At 1× a 128×128 frame maps directly to 128×128 displayed pixels.

The [display gate](../src/Display.tsx) requests landscape orientation at launch, resume and fullscreen transitions. When the mobile OS leaves the viewport in portrait, rotate the complete game and its overlays 90° clockwise. Transform safe insets and tap coordinates with the frame. Desktop portrait and square windows pause play. [Screen fitting](../src/pixels.ts) measures available physical pixels after safe insets and uses the largest whole multiplier that fits both axes. On phones, measure the small CSS viewport in a tab and the large CSS viewport in fullscreen. Hold the frame and its input coordinates steady across transient browser overlays. On installed phones and in mobile fullscreen, retain the last fitted frame across system bar reductions of up to 64 CSS pixels per axis near full screen. Compensate for any reported window displacement in whole device pixels. Refit for larger changes like split screen. Refresh the safe insets when the stable dimensions, orientation, display mode or density changes. Extra space stays outside the game. Below 960×540, pause and request a larger viewport. An 844×390 viewport at 3× device density fits 1920×1080 physical pixels before safe insets. The same viewport at 2× fits 960×540.

Use these **fixed source cells** for originals, variants, recolors, animation frames and modular parts. Width and height count square source pixels, including transparent padding. A cell defines an artboard. It never grants reach, sets collision, or forces every character to fill the same space.

| Artwork | Native canvas | Registration and display |
| --- | --- | --- |
| Equipment, Reward, menu, map marker and noncombat HUD icons | 16×16 | One drawing. Render at 16 logical pixels with the same scale as the interface. Keep the surrounding control large enough for touch. |
| Overworld and dungeon terrain | 64×64 | One native drawing per terrain tile, displayed at 32×32 logical units. Larger features may span tiles. |
| Town and interior tiles, props and window frame pieces | 16×16 | Align edges to the tile grid. Repeat window edges between fixed corners. |
| Map characters, including NPCs | 128×128 | Reuse the full stance at battle scale. Anchor the feet to the character’s position. |
| Battle poses for players, Enemies and Independent Skills | 128×128 | Keep a stable anchor across poses, layers and variants. Record visible bounds separately from the transparent padding. |
| Character and creature portraits | 64×64 | Use the [headshot standard](#headshot-standard) for each portrait, including palette variants. |
| Ambient details outside combat | 16×16 | Use the native scene grid. Review each ambient loop separately. |
| Combat background and matching overlays | 680×540 | Align the full-height scene with the five fixed Zones. Keep the side panel separate. |
| Town entrance with side panel | 680×540 | Draw the entire scene 1:1 beside the 280×540 panel. Match local battlefield scale. Keep actors separate at their native size. |
| Town interiors with side panel | 680×540 | Apply the [interior scale standard](visual/README.md#interior-scale) at 1× with the same 280×540 panel. Use the local Rest room for scale. |
| Full-screen location illustration | 480×270 | 16:9. Protect the subject in narrow layouts and separate the UI. |
| PWA launcher | 48×48 | [B · Full Title](visual/approved/launcher-01/B-Full-Title.png) supplies the 192 and 512 px nearest-neighbor install exports. Check the maskable safe area. |
| Browser favicon | 16×16 | Use the approved [01 · Golden M](visual/approved/favicon-01/01-Golden-M.png) at native size. |

Draw on the native grid. Keep integer coordinates, nearest-neighbor enlargement and hard transparent edges on icons and battle silhouettes. Never smooth an icon, squeeze axes independently, or clip a full sprite at a cell boundary. Scale both axes uniformly. Use integer scaling only. Reposition or layer sprites in crowded Zones without changing their size. A browser or OS may still map a CSS pixel to a fractional device pixel.

Pack complete cells with lossless artwork and leave unused cells transparent. Complete the [three review passes and obtain designer approval](ASSET-REBUILD.md#approval-for-every-batch) before integration. Then register cell dimensions and atlas indexing in [pixels.ts](../src/pixels.ts) and every production sheet in [the asset checks](../tests/assets.spec.ts). Verify the packaged game on desktop and landscape phones, including crowded layouts, offline use, launcher masks and scene changes.

### Battle Sprite Review

Compare each battle pose alongside the [approved frames](visual/source-grid-128/frames/) in a complete 128×128 frame, at 1× and at the same integer enlargement. Use a shared baseline and pixel scale. Never trim transparent margins and zoom individual samples to fill the preview. Compare at a common reference size before testing smaller or larger appearances in formation.

Use a shared baseline two source rows above the bottom of the cell. Allow layering in crowded Zones. Select a banner to read the occupant list and use Target to select any participant.

### Headshot Standard

- Capture a 64×64 rectangle directly from the 128×128 stance. Record its top-left pixel per form, measured from (0, 0). Use the same rectangle for palette changes. Preserve every pixel and its transparency. No redrawing or resampling.
- Reuse one crop per form across screens. Use the [04d origins for the original eight](../scripts/sprites/portrait.ts), including Rowan at (34, 15) and P03 / design-03 at (34, 14). Later sheets record their own origins. Mirror the extracted crop for the opposite facing. Check the face or identifying core at 1× and enlarged beside its source.
- Use [portraitBox](../src/pixels.ts) for a clear 64×64 opening. Compact cards use 72×72 with four pixels on each side. Detail and transfer cards use 80×80 with eight pixels on each side. Keep all trim outside the opening. Draw the backing and corner accents before the headshot.
- Compact side-panel frames start at x = 698 and art at x = 702. Center each frame vertically in its row. Rest, service headers and progression have different row heights. Keep each coordinate integral. Apply integer scaling to the composed screen.
- **Use the active interface palette.** Pass the current panel’s theme into the [portrait renderer](../scripts/sprites/portrait.ts) at every draw. The accent and both backing shades travel together. Mill Town and Windmill Hills share green. Bellwater and Riverside Plaza share teal. Preserve shared brass trim and the red Enemy cue. Supply the role separately from facing, model and crop. Include the theme and role in any frame cache key.
- Declare both jewel colors, backing shades and control colors before adding a panel theme. Unknown themes must fail review. Check the same headshot as the theme changes in travel, combat, the Battle Log and services. Verify the rim and both exposed backing shades against the local panel palette independently of the original screenshot.
- For 80×80 Skill detail, recipient and transfer frames, retain the brass surround and use the active theme’s flat detail backing. Use the [approved v3](VISUAL-REVIEW.md#batch-08i-v3) local trim inside the brass.
- Compare rendered pixels against the source crop and the approved Party border geometry. Check solo and full Rest lists, both facings, local palettes and the exposed portions behind dialogs. See [08i v2](VISUAL-REVIEW.md#batch-08i-v2).

### Interface Colors

Use one rule per element on every screen. A color that happens to match another slot in one location still has its own purpose. For example, Riverside teal and the AP indicators can match without sharing a reference.

| Element | Color rule |
| --- | --- |
| Leather, neutral Zone banners, recessed surfaces, primary and secondary button fills, secondary edges | Use the current panel theme. Keep the same button shades in menus, combat and overlays. |
| Party portrait trim, including service headers | Use the base of the local jewel pair with the theme’s portrait backing. Keep brass corner ornaments separate. |
| Decorative diamonds | Use both local jewel shades on corners, headings, dividers, primary buttons, selections and map frame ornaments. Apply the rule to small diamonds too. |
| Combat and resource cues | Keep AP, Acting and pending Reaction markers mint, Enemy and Target cues red, damage bars red and current Wealth gold. Health status colors stay fixed by state. Preserve brass hardware and targeting corners. |

Market, Fusion and Personal Flaws show the selected player’s headshot alongside their Wealth. Keep the resident in the room. An actor-specific detail view shows its subject.

In [08i v3](VISUAL-REVIEW.md#batch-08i-v3), [panelPalette](../scripts/sprites/palette.ts) supplies the shared colors. Pick a hue from the local environment or controls. Check it against the leather, portraits and primary button at 1×. Review checks flag a trim below 3:1 against its backing, a jewel highlight below 4.5:1 against the button face or a highlight below 1.7:1 against its base. Inspect the rendered result as well.

### Exploration Scale

Use the same 128×128 frame in battle, overworld and dungeon views. Register the pilot feet at (64, 126). Use the foot anchor for position and depth. Mirror horizontally for left and right travel. Keep the last horizontal facing during vertical movement. Preserve visibility of nearby entrances, exits and threats when the sprite overlaps them.

[Overworld movement](VISUAL-REVIEW.md#batch-07c-v4) uses four directions on an 8×8 native-pixel grid. Each terrain tile spans eight steps along either axis. Check collisions with the 25×13 foot area throughout each step. Keep sprite size constant.

At 1× the 680×540 map shows about 11×8 terrain tiles including partial edges. Draw terrain directly at 64×64. Use the extra pixels for distinctive materials, irregular edges and connected paths. Keep ground contrast low enough for characters and route markers to stand out. Review repeated tiles in a full map with the camera moving across seams.

### Clarity at Gameplay Size

Use broad connected light and shadow areas, a strong contour and a few identifying details in each stance. Check identifying facial details in the portrait crop. Compose atmospheric backgrounds with quiet staging space and crisp ground lines. Avoid shrinking a busy illustration and sharpening the result to simulate pixel art. Compare poses over every setting at native and phone sizes. Check new icons for a clear silhouette, a light-facing plane and a shaded edge at 16 px. Draw a six-pip face on the die.

## What Counts

- A **base** needs its own readable design. For a creature, change the silhouette and anatomy. For a background, change the composition and landmarks. For a tileset, supply a distinct, usable collection of terrain and connections.
- A **drawn variant** retains its base and changes the visible art, such as a different shell or roof. A **recolor** changes only the palette. Count drawn variants separately. Recolors contribute nothing to production minimums. Frames, poses, facings, portraits, crops, scale exports and procedural combinations never add bases.
- Count a shared design once. A recolor cannot qualify as an exclusive design. Select a base first, then an approved form within that family. Adding palettes must never increase how often a creature appears.

## Approved Minimums

### Creatures

| Access | Bases | Extra drawn variants | Drawn forms |
| --- | ---: | ---: | ---: |
| Shared by Enemies and Independent Skills | 256 | 64 | 320 |
| Enemy only | 256 | 64 | 320 |
| Independent Skill only | 256 | 64 | 320 |
| **Unique catalog** | **768** | **192** | **960** |

Enemies and Independent Skills each draw from **512 bases and 640 drawn forms**. Each has access to the shared pool and its own exclusive pool. Count the shared pool once in the unique catalog. Reserve 32 of the 256 Enemy-only bases for distinctive bosses. No form determines its build, tier or Tags. New monsters during play come through rare random [Independent] Skill Rewards.

For budgeting, each region averages 96 bases, with 32 shared, 32 Enemy-only and 32 Independent-only. Assign each base a home for counting and allow appropriate appearances elsewhere. Plan one extra drawn form for every four bases across each pool. For example, a Lantern Frog with a different shrine roof is a variant. A walking lighthouse with a different body plan merits its own base. Neither implies an evolution rule.

Deliver a battle stance and matching portrait for all 960 drawn forms. Keep still idles. Use the [approved movement](VISUAL-REVIEW.md#batch-05-v1) to shift intact sprites by whole pixels. Keep combat free of visual effects. Use deliberate palette ramps and preserve distinguishing features in the portrait, menus and battle.

### Players and NPCs

Select a complete character model at creation. Keep the choice for the Journey. Offer the [whole shared roster](visual/README.md#shared-character-roster) in [Gallery A](visual/approved/interface-04d/Gallery.png). Cast the other roles from the remaining models. The two original production targets below track distinct artwork contributions to one roster. Both groups are available to players and NPCs.

| Asset | Base minimum | Additional work | Result |
| --- | ---: | --- | --- |
| Initial character designs | 64 base models | 1 additional drawn appearance per base | 128 drawn forms |
| Additional character designs | 64 people | 1 additional drawn outfit per person | 128 drawn forms |
| Named NPC portraits | 24 people from the shared roster | 2 additional expressions per portrait | 72 expressions including neutral |

Use the same saved appearance choices for battle, portrait and exploration. Align head, hands and feet per pose. Check each design in a still stance, portrait and map view. Check attack and Defend for combatants. Source any additional NPC expressions from matching stance frames. Keep cosmetic layers independent of [Transferable] Skills and all mechanical choices.

Review complete models as units. Check hats against hair, coats against legs and foot placement against the ground line. Persist the selected appearance across all views for the Journey. Keep the catalog available at creation without unlocks or a modular editor.

### Icons, Interface and Effects

| Asset | Base minimum | Additional work |
| --- | ---: | --- |
| Bane and Boon text | 47 definitions | Show the name, bound variables and Magnitude where applicable. No art required. |
| Equipment and Reward icons | 64 | 1 drawn alternative each, 128 drawings |
| Menu, map and noncombat HUD symbols | 48 | 16 per group. Derive focus, disabled and selected states without recoloring the meaning |
| Interface frames | 1 coordinated set | 8 regional treatments. Keep typography, layout, focus and danger cues stable |
| Combat feedback | Shared movement | Attack lunge, Damage recoil, Defend and Combat Zone movement. Keep the results legible with motion disabled. |
| Ambient effects outside combat | 12 loops | 2 treatments per loop, 24 looks across wind, water, embers and other local details |
| App identity | 1 launcher master, 1 wordmark and 1 favicon | Check install sizes and masks against the launcher master. Review the native 16×16 favicon separately. |

Use clickable Skill names and ordered bracketed Tags throughout the game. Keep combat free of icons and use the approved targeting corners and text. A broader mechanical catalog can require more art. These are coverage floors, never limits. Avoid adding counts across categories that reuse art.

### World and Locations

| Asset | Base minimum | Additional work |
| --- | ---: | --- |
| Overworld tilesets | 8 × 48 source tiles | 16 extra drawn alternates per set, 512 tile drawings |
| Dungeon tilesets | 16 × 64 source tiles | 24 extra drawn alternates per set, 1,408 tile drawings |
| Town and interior tilesets | 8 × 48 source tiles | 16 extra drawn alternates per set, 512 tile drawings |
| Landmarks and map markers | 48 | 1 structural variant each, 96 looks |
| Props and interactables | 128 | 1 alternate or changed state each, 256 drawings |
| Location backgrounds | 32 | 1 alternate lighting or weather treatment each, 64 looks |
| Combat backgrounds | 48 | 2 lighting, weather or foreground treatments each, 144 looks |

Budget eight visually distinct regions to estimate work. Each gets one overworld kit, two dungeon kits, one town kit, four location scenes and six combat stages. Example location subjects are a town entrance, shop, rest site and landmark. Example battle subjects are two wilderness routes, a landmark, two dungeon interiors and a boss arena. Revise the allocation when the world map is decided.

Use the [native canvases](#native-pixel-canvases) for each tileset. Include complete edges, inner and outer corners, paths, crossings, doors and terrain transitions as appropriate. A set must cover every supported connection even if that exceeds its target. Generated joins, rotations, lighting filters and palette shifts add zero source tiles. Include walkable boundaries, hazard cues and paired open or closed states where relevant. Test seams, navigation and legibility on generated maps.

For objects that change shape, draw each state around the same ground anchor. Compare the states at 1× and 2× with the player in reach. Check that feet, hinges and fixed fittings line up. Draw changing water and terrain beneath permanent foreground structures. Compare the same view before and after the change and while scrolling to catch clipped silhouettes.

Separate scenic location views from playable battle stages. Keep all five Combat Zones readable with clear footing throughout the battlefield. Verify silhouettes against the lightest and darkest parts of each scene. Preserve local identity through geography, architecture, materials and light. Use the same controls in Bellwater’s violet dusk, Windmill Hills’ greens and Ember Foundry’s copper shadows.

Before placing props in any location or battlefield, describe how people use the place, where they walk and what supports each object. Group related objects where they would be used. A bench and signal lamp can share a promenade, while mooring posts need access to the water. Give one silhouette priority, echo a local motif in the smaller details and leave deliberate gaps between groups. Check the sightlines and paths with characters present. Leave out objects that only fill empty space.

## Production Order and Checks

For each batch, write a short regional brief, sketch silhouettes, prepare original work and review it in isolated scenes. Use stable IDs to match approved files to the game. Record family, pool, drawn variant, portrait, footprint, anchor, region and file size. Test appearance persistence across menus and reloads. Keep cosmetic randomness separate from generation and combat. Follow the [generation rules](GENERATION.md) and the [visual checks](VISUAL-REVIEW.md).

Record compressed bytes and decoded texture memory separately. Load only needed scenes into memory and keep required assets available offline. Divide the measured production time and bytes by approved bases, then project the cost of the remaining catalog before scaling up production.
