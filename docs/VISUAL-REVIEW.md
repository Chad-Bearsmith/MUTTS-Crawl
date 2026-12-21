# Visual Review

## Build Review 31f · Environmental Zone lettering

**Designer approved 31f v2 · centered EZ**, including the 31e combat interactions and frame. Only EZ is approved for integration. [Review entry](../scripts/zone-study/review/main.tsx) · [Production frame](../src/encounters/encounters.css) · [Browser checks](../scripts/zone-study/review/browser.mjs). The 0.8.19 game uses [EZ](../src/encounters/Encounters.tsx) with the shared frame and UI Revision 2 lettering. The offline review opens with EZ. The three controls below the field change the marker without disturbing the current encounter. No new production artwork.

1. **Lettering.** Compared EZ, i and ? under the same banners in Sunken Kiln, Flooded Belfry and Windmill Hills. At 960×540 the large EZ and shadow used the full 32 px opening. The first pass centered the 24×16 px shadowed bitmap. In v2 the visible 22×14 px lettering moves one native pixel right and down. Screenshot measurements inside the 32×32 px opening confirm 5 px on both sides and 9 px above and below. At 2× these margins are 10 px and 18 px respectively. The browser checks measure the visible letters separately from the shadow in the frame and target list. The adaptive frame and 48×48 hit area are unchanged.
2. **Placement.** The final review passed inspection and position checks for 91 layouts on seven battlefields. Reviewed the target list and a crowded Reaction with the count beside the marker. Clear columns remain empty. Changing letters preserved the selected shared source.
3. **Controls and export.** Tested the standalone HTML in Chromium at 960×540 and 1920×1080, including Enter, Escape and simulated landscape touch at 844×390 CSS pixels with device scale 3. Checked inspection, partial and full removal, delayed choice, Enemy results, Deployment and pending Reactions. The 14 focused combat tests passed. The live playtest is unchanged.

## Build Review 31e · Environmental Zones · Study 03

**Drawings rejected.** All nine 16×16 designs are retired. Do not reuse them. Retain the [adaptive frame](../src/encounters/encounters.css) for the next study. The 31d guide and generation plan remain approved.

1. **Source.** Checked silhouettes and color clusters at 16 px, 32 px and 6×. The bell, leaf, ward, steam, glass and gear identify dungeon themes. A pennant, wave and flame cover related outdoor settings. The first bare gear blended into the Kiln furnace. A dark inset with local panel trim separates it from the scenery.
2. **Composition.** Inspected native field, target, roster, confirmation, Enemy example and group Reaction views. All seven field palettes use a centered 32×32 mark and a 48×48 inspection area below the banner. Counts sit to one side. All 91 occupied layouts passed hit and position checks. The reserved space clears one to eight combatant slots in each column.
3. **Interaction and export.** Tested the bundled HTML in Chromium, including keyboard, desktop 1× and 2×, and simulated landscape touch at 2×. Inspection preserved pending decisions. Partial and complete removal updated the appropriate controls. Clear columns had no marker or keyboard stop. The [combat review](BUILD-REVIEW-31E.md) records the evidence and remaining release work.


## Build Review 31b · Environmental Zones · Study 02

**Rejected.** Both Pendant A and Book B are retired, along with Study 01. Do not reuse any of these treatments. Free inspection under affected banners remains the design goal. Clear columns get no inspection controls. [Review 31c](BUILD-REVIEW-31C.md) covers the generator independently of any artwork.

Historical checks follow for the rejected study only.

1. **Source.** Checked original Pendant A and Book B at 1× and 6× with each field’s existing jewels. Strengthened page edges and the gutter of the book. Tested the unboxed 16×16 master at 2× with a 32×32 extent centered at y = 72 under the appropriate banner.
2. **Composition.** Reviewed Flooded Belfry, Windmill Hills and Ember Foundry across deployment, combat and eight occupants in III. Keep the marks away from the count, actors and target selector. Remove the entire inspection button when its final source effect disappears.
3. **Export.** Checked 768 states and 864 inspections across Chromium 1200×800 @1, 1024×768 @2, 844×390 @2 and 915×412 @2.625. Verified keyboard, touch emulation, native minimum, clear gaps, partial removal and complete cleanup. Physical phones and live combat controls remain open.

## Build Review 21 · Multiple Enemy encounters

[Interactive study and test routes](BUILD-REVIEW-21.md) · Designer approved the group count, roster, targeting, Reactions and results in `MUTTS-Build-Review-21.html`. Integrated in 0.8.13 using the approved assets. The encounter switcher and turn restart remain exclusive to the study. Checked earned two- and four-Enemy rosters at 960×540, including long names, count placement, two-page targeting and native portrait frames.

1. **Source** — Checked the seven approved fields with their existing leather palettes, current roster art, native portraits and generated map approaches. A single lead appearance represents a group at an ordinary encounter site.
2. **Layout** — Checked all five Zones and the side panel across seven themes. Removed the spare scrollbar gutter on fixed roster rows. Aligned compact frames at x = 698 and portrait art at x = 702. Compared multi-selection, defeated units, incoming attacks, critical choices, before-and-after damage and a single group payout.
3. **Export** — The standalone recording passed 42 Chromium captures and 50 geometry checks. Desktop covered 960×540 and 1920×1080. Touch emulation covered 844×390, 915×412 and a rotated 390×844 fallback. The portable document made no external requests. Physical device review remains open.

## Playable UI corrections and mixer

The designer approved the Settings mixer and playtest fixes for release. The subsequent alignment audit applies the [approved Revision 2 spacing](visual/review/ui-v2/plan.md) to the live interface. The art, audio recordings and save format are unchanged. The Settings controls are in [View.tsx](../src/journey/View.tsx), [play.css](../src/journey/play.css) and [sound.ts](../src/sound.ts).

1. **Placement** — Compared the original Pages build against the visible inner edges of the leather. Its opening sat two native pixels to the right of the controls. Keep the lining aligned to the centered opening at x = 696–943, including the map, combat and town. Keep 16 native pixels on either side of each full row, the portrait artwork at x = 702 and the status ink eight pixels inside the strip. Center bitmap ink independently of its shadow.
2. **Coverage** — Captured 106 states per profile on the production build, including all seven palettes, long names, scrolled lists, both towns, travel, combat decisions, results, recovery and progression. Checked 57 cards per profile. All 84 unobscured panel samples at 1× had matched seams across the 458 tested rows. Checked controls in the two long combat dialogs after scrolling each one into view. Target corners extend two pixels beyond their sprite on purpose.
3. **Playback** — The [browser checks](../tests/interface.spec.ts) cover stable title selection, the single Crossing traveler, independent mixer settings and mute, silent blocked steps, scene controls, and painted alignment at native output and on an emulated landscape phone. Lay out the 960×540 game before scaling it as a unit. Check top-layer dialogs and tips separately. Hardware and other browser engines remain outside this test.

## Playable Review 01

The designer approved this combined interface for release to main and Pages with [Bestiary headshots](visual/approved/playable-01/Bestiary-Headshots.png) and [pagination](visual/approved/playable-01/Bestiary-More.png). The [approved file list](visual/approved/playable-01/SHA256SUMS) covers 17 native captures. The name-only study is superseded. The captures document the decisions. Runtime draws the panels and text over the approved masters.

1. **Layout** — Checked the combined turn, Reaction, Critical, result, defeat, reward, Evolution, Training and menu states at 960×540. Kept each compact portrait at 64×64 in its 72×72 frame. Evolution keeps its Tag and BP even if the player declines the cosmetic choice. A form without an alternate drawing can change its name.
2. **Bestiary** — Replaced the original name-only rows. Four complete entries fit on a page. Checked the empty state and both populated pages. Names and headshots have no action. Only the page controls and Back accept input. Encountered forms use the first drawing seen, with no Enemy build data.
3. **Release** — Exercised a save during combat, the Battle Log, Skills, prompts, offline replay and both outcomes. Checked the restored turn panel for overflow. Tested landscape input and saves in Chromium, including an emulated touch phone. The production check compares the launcher and all 15 audio files with their masters and scans the build against retired digests.

## Official Sprite References · Source Grid 128

The designer approved [these eight reconstructions](visual/README.md) as the style and quality baseline for all visual assets. Integration remains a separate decision.

1. **Source** — Compared the faces with the approved illustration and inspected all eight at 1× and enlarged, including edges on contrasting backgrounds.
2. **Layout** — Checked static five-Zone formations with eight figures layered in one Zone. Live desktop and phone gameplay checks remain pending the playable rebuild.
3. **Files** — Verified all 34,132 opaque pixels against their mapped source regions, binary transparency and exact agreement between individual frames and the native sheet. The 8.5 build remains a notice. Offline gameplay checks are pending.

## Character Workflow Study 01

The designer selected **Direct Sheet D** for new human character studies. The original eight remain the only official visual references. [Study archive hashes](visual/direct-sheet-d.sha256) identify the historical input, tools and outputs. Use the [approved character set](visual/approved/sheet-d/characters.json) for gameplay. The study atlas predates three mouth corrections.

1. **Source** — Compared the approved frames, illustration-first subjects and direct sheets at 1× and 3×. Sheet D used the finished sprites as its sole image input.
2. **Layout** — Checked eight Sheet D figures in one simulated Combat Zone at 960×540 and 2×. No live gameplay or device test.
3. **Files** — Verified reproducible exports, source samples before ink adjustment, binary alpha and exact headshot crops.

**Native Assembly rejected for components and recolors.** The brightness and color thresholds missed coat pixels and merged distinct shades. The original study's variant recommendation is withdrawn. No alternative palette method has been approved.

### Direct Sheet D · Approved Character Sprites v1

**Designer approved all eight for use as character sprites.** The [final file hashes](visual/approved/sheet-d/SHA256SUMS) identify the exact [stances](visual/approved/sheet-d/characters.png), [headshots](visual/approved/sheet-d/headshots.png) and [frame data](visual/approved/sheet-d/characters.json). Integration awaits the playable rebuild.

| Approved source | Characters |
| --- | --- |
| [Direct-Sprites, unchanged](visual/direct-sheet-d.sha256) | D01 Book Traveler, D03 Innkeeper, D04 Feathered Hat, D05 Helmet Bearer, D07 Glassworker |
| [Sheet-D-01, revised mouths](visual/sheet-d-01.sha256) | D02 Staff Bearer, D06 Ferryman, D08 Scroll Bearer (previously labeled Scroll Carrier) |

The revised frames supersede the original D02, D06 and D08. Approval covers the eight base appearances, their identical map stances and direct headshot crops. Variants and recolors require separate review.

1. **Source** — Compared the original and revised faces at 1×, 3× and 6×. Only the mouth areas changed, by 2, 5 and 4 pixels respectively.
2. **Layout** — Checked full-size stances in a simulated eight-figure Zone, with integer desktop and landscape phone previews. All edited pixels remain visible. Live device tests await the playable rebuild.
3. **Files** — Verified all eight frames against the reviewed lineup and both source archives. The three revisions account for all 11 changed pixels. Transparency, anchors and headshot crop coordinates are unchanged.

## Enemy Workflow Study 01

**Designer approved all 16 original base sprites** in the bottom two rows of the 32-sprite lineup. The [frame index](visual/approved/enemy-study-01/creatures.json) records the reviewed lineup hash, IDs, source cells, flight offsets and 64×64 crop origins. The [approved file hashes](visual/approved/enemy-study-01/SHA256SUMS) identify the exact PNGs from the [study archive](visual/enemy-study-01.sha256).

| Sheet | Approved bases in reading order |
| --- | --- |
| [C01–C08](visual/approved/enemy-study-01/roster/stances.png) | Undead Courier, Lantern Frog, Belltower, Gryphon, Reed Fox, Scarab, Rootling, Bellcat |
| [C09–C16](visual/approved/enemy-study-01/studies/stances.png) | Heron Mask, Kiln Crab, Badger Bailiff, Vellum Wyrm, Briar Boar, Mourning Moth, Thorn Keeper, Marsh Imp |

**Enemy Refinement 02 rejected.** Keep the original C07, C12, C15 and C16. This decision supersedes earlier Batch 02 studies of the same subjects. Variants and recolors require separate review. The original eight characters remain the sole style reference.

1. **Source** — Compared 56 trials at 1× and 3×. Selected whole frames with connected silhouettes. The designer preferred the original four drawings after reviewing the alternatives and approved the complete set at 2×.
2. **Layout** — Checked two static five-Zone formations at 960×540 and 2×, including landscape phone simulations. Eight figures shared Zone III at full scale. No physical device or gameplay tests.
3. **Files** — Verified the extracted archive and rebuilt 56 identical frames. Matched all 16 approved stances against the 2× lineup pixel for pixel. Verified both stance sheets and all 16 direct headshot crops against their source frames.

## Creature Study 02 v1

**Designer approved six bases.** The [approved set](visual/approved/creature-study-02/creatures.json) contains C17 Clock Owl, C18 Star Wisp, C20 Snow Owl, C21 Candle Sexton, C22 Thistle Hare and C23 Kiln Newt. The [six stances and direct crops](visual/approved/creature-study-02/SHA256SUMS) match their individual [submission files](visual/creature-study-02.sha256) byte for byte. The two compact sheets contain only these six entries, in that order.

**C19 Tea Spirit rejected.** Retire its drawing, portrait and mixed sheets. The cast entry remains unchanged. [C24 Tidehouse Snail v2](#c24-tidehouse-snail-v2) supersedes the original snail and its portrait.

1. **Source** — Compared two sheets at 1× and 3× with Source Grid 128. Selected B2, B3, B6, B7, A1, B4, B5 and B8 as whole frames. Replaced the detached steam and separated the newt’s feet. Each selection has one connected silhouette.
2. **Layout** — All eight fit together at native scale in one 136×540 Zone in the static test formation. Verified landscape simulations at 1688×780, 1920×1080 and 2532×1170. No live play or device checks.
3. **Files** — Rebuilt the selections from the extracted archive and verified 27,981 source samples, binary transparency, eight 64×64 direct crops and exact 2× scaling. The upper four rows match the previous lineup pixel for pixel.

### C24 Tidehouse Snail v2

**Designer approved the corrected C24 stance and direct portrait.** The [approved files](visual/approved/tidehouse-snail-v2/SHA256SUMS) match the [reviewed v2 exports](visual/tidehouse-snail-v2.sha256) byte for byte. The [frame index](visual/approved/tidehouse-snail-v2/creatures.json) preserves the original anchor and crop. Both v1 files are retired.

1. **Source** — Compared the eyes at 1×, 2× and 4×. Matched the pupils and direction of gaze within the existing eye outlines. Only 36 pixels changed. The stalks, shell and cottage are unchanged.
2. **Layout** — Verified all 5,600 opaque snail pixels remained visible with seven other creatures in a single Zone. Checked integer scaling at 1688×780, 1920×1080 and 2532×1170 using static previews.
3. **Files** — Checked unchanged alpha, the 128×128 frame, the 64×64 crop at (64, 52), exact enlarged pixels and the extracted archive. Live play and device checks await the rebuild.

## Asset Rebuild Batches

Follow the [batch review process](ASSET-REBUILD.md#approval-for-every-batch). Use one entry per submission. Link the file list and hashes, three check results, designer decision and any approved subset. Keep superseded revisions marked. Record game verification and publication separately.

| Batch | Scope | Review files and checks | Designer decision | Integration |
| --- | --- | --- | --- | --- |
| Sheet D v1 | Eight character bases and direct headshots | [Approved set and checks](#direct-sheet-d--approved-character-sprites-v1) | All eight approved with D02, D06 and D08 revised | Pending playable rebuild |
| Enemy Study 01 | Sixteen creature bases with direct crops | [Approved set and checks](#enemy-workflow-study-01) | Original C01–C16 approved. Refinement 02 rejected. | Pending playable rebuild |
| Creature Study 02 v1 | Four airborne Independent Skills and four new concepts with direct crops | [Approved subset and checks](#creature-study-02-v1) | C17, C18 and C20–C23 approved. C19 rejected. C24 superseded by v2. | Six bases pending playable rebuild |
| C24 v2 | Tidehouse Snail eyes and direct crop | [Approved files and checks](#c24-tidehouse-snail-v2) | Corrected stance and portrait approved | Pending playable rebuild |
| 01 v1 | Separate headshots and walkers | Superseded by v2 | Retired | Do not use |
| 01 v2 | Rowan and design-03, direct crops and full-size map stances | [Review hashes](visual/batch-01-v2.sha256) · Both crops matched all 8,192 source pixels combined. Both stances matched at 1×. The landmark two steps north was hidden at 32 px and visible at 64 px. | Approved the shared stance, 64×64 crop and 64×64 movement cell standard | Mock-ups only. Device checks and runtime approval pending. |
| 02 v1 | Lantern Frog, Bellcat and Clock Owl, three palettes each | [Review hashes](visual/batch-02-v1.sha256) · Checked silhouettes and expressions at 1× and 3×, both Bellcat facings and three neutral Zone layouts. All nine 64×64 crops matched exactly. Phone and desktop simulations preserved integer scaling. | Revise shading. Base stances superseded by v2. Alternate palettes closed under the [06b decision](#batch-06b-decision). | Mock-ups only. No live device tests or integration. |
| 02 v2 | Moss, Ginger and Midnight base stances with direct portrait crops | [Review hashes](visual/batch-02-v2.sha256) · Compared all eight official characters at 1× and 3×. Checked both Bellcat facings and simulated desktop and phone scaling. Three silhouette masks unchanged and all 12,288 crop pixels matched. | Designer requested native drawing. Frog superseded by v3. Bellcat and Clock Owl on hold. | Mock-ups only. No device playtest or integration. |
| 02 v3 | Lantern Frog, Moss only. Original 128×128 grid and 64×64 crop | [Review hashes](visual/batch-02-v3.sha256) · Inspected anatomy and compared all eight references at 1× and 3×. Verified the grid, direct crop and simulated display scales. | Designer rejected the style match. Superseded by v4. | Mock-up only. No device playtest or integration. |
| 02 v4 | Lantern Frog, four studies from a new source sheet. C proposed. | [Review hashes](visual/batch-02-v4.sha256) · Compared all eight references at 1× and 3×. Checked simulated phone and desktop scaling. Verified all 5,631 source samples and the direct portrait crop. | Designer requested simpler shading and stronger contrast. Superseded by v5. | Mock-ups only. No device playtest or integration. |
| 02 v5 | Lantern Frog, Moss stance and portrait with revised shading | [Review hashes](visual/batch-02-v5.sha256) · Compared all eight references at 1× and 3× and checked contrast against v4. Verified desktop and phone simulations, all 5,781 opaque samples and the direct crop. | Designer requested a middle ground between v4 and v5. Superseded by v6. | Mock-ups only. No device playtest or integration. |
| 02 v6 | Lantern Frog, Moss stance and direct portrait | [Review hashes](visual/batch-02-v6.sha256) · Compared the eight characters and both previous revisions at 1× and 3×. Checked simulated layouts. Verified all 5,837 samples and the portrait crop. | Designer preferred v5 and requested a shading pass on that drawing. Superseded by v7. | Mock-ups only. No device playtest or integration. |
| 02 v7 | Lantern Frog, Moss shading and direct portrait on the v5 drawing | [Review hashes](visual/batch-02-v7.sha256) · Compared both frogs with eight references at 1× and 3×. Checked simulated layouts and portrait. Verified identical v5 silhouette, boundary colors and dark linework. | Designer rejected the style match. Superseded by v8. | Mock-ups only. No device playtest or integration. |
| 02 v8 | Lantern Frog and Undead Courier, shared illustration and direct crops | [Review hashes](visual/batch-02-v8.sha256) · Compared all eight original frames at 1×, 2× and 3×. Checked simulated layouts, both portraits and 9,532 visible source samples. | Designer requested another reconstruction. Retained for comparison with v9. | Mock-ups only. No device playtest or integration. |
| 02 v9 | Lantern Frog and Undead Courier, same illustration and silhouettes as v8 | [Review hashes](visual/batch-02-v9.sha256) · Compared both revisions and eight official characters at 1×, 2× and 3×. Checked simulated layouts, all 9,532 source samples, unchanged masks and exact headshots. | Designer requested local pixel refinements. Retained for comparison with v10. | Mock-ups only. No device playtest or integration. |
| 02 v10 | Lantern Frog and Undead Courier, native detail pass and direct crops | [Review hashes](visual/batch-02-v10.sha256) · Compared with v9 and the eight references at native size and enlarged. Checked six and eight occupants in simulated Zones. Verified the original palettes, three cleared Frog pixels, unchanged outer bounds and 8,192 exact portrait pixels. | Superseded by [Enemy Study 01](#enemy-workflow-study-01) C02 and C01 | Do not use |
| 03 v1 | Riverside Plaza · three alternative backgrounds | [Retirement record](#riverside-plaza--batch-03-v1) | Rejected for style | Do not use |
| Environment 01 v1 | Quince Orchard · 11 individual pieces and the eight official sprites | [Review files and checks](#environmental-study-01-v1) | Environmental style direction approved | Mock-ups only |
| 03 v2 | Riverside Plaza · one original background | [Retirement record](#riverside-plaza-v2) | Rejected for visual style and pixel scale | Do not use |
| Riverside section 01 | Riverside Plaza · 448×320 crop, separate pieces and eight official sprites | [Review files and checks](#riverside-section-01) | Pavement and water rejected for style | Superseded |
| Riverside section 02 | Riverside Plaza · revised flagstones and river in the same crop | [Review files and checks](#riverside-section-02) | Selected for the full battlefield study | Mock-ups only |
| 03 v3 | Riverside Plaza · full 680×540 battlefield assembled from Section 02 with the eight official characters | [Review files and checks](#riverside-plaza-v3) | Keep the pavement, river and retaining wall. Replace the prop arrangement. | Superseded composition |
| 03 v4 | Riverside Plaza · raised tree planter, public bench and Bellwater signal lamp | [Review files and checks](#riverside-plaza-v4) | Designer flagged the bench. Keep the other elements. | Superseded composition |
| 03 v5 | Riverside Plaza · planter and signal lamp | [Review files and checks](#riverside-plaza-v5) | Comparison for the composition study | Mock-ups only |
| 03 v6 | Riverside Plaza · trial 85, heron signal lamp and passing ferry | [Review files and checks](#riverside-plaza-v6) | Designer flagged how the props meet the scene | Comparison only |
| 03 v7 | Riverside Plaza · planter, parapet and ferry waterline | [Review files and checks](#riverside-plaza-v7) | Designer rejected the assembled scene as flat and awkward | Do not use |
| 03 v8 | Riverside Plaza · three independently generated whole scenes | [Review files and checks](#riverside-plaza-v8) | Designer selected C for refinement | Mock-ups only |
| 03 v9 | Riverside Plaza · C2 and C4 refinements of C | [Review files and checks](#riverside-plaza-v9) | Designer prefers C4 for comparison | Mock-ups only |
| Battlefield Study 01 | Windmill Hills, Flooded Belfry and Sunken Kiln | [Review files and checks](#battlefield-study-01) | Designer likes F3 and K3, requested review of H2 | Mock-ups only |
| Windmill Hills 02 | Hilltop clearing · H7, H8 and H9 | [Review files and checks](#windmill-hills-02) | Designer prefers H9 | Mock-ups only |
| 03 · Standard | Riverside Plaza C4, Windmill Hills H9, Flooded Belfry F3 and Sunken Kiln K3 | [Environmental standard](#environmental-standard) | Approved as environmental references | Documentation only |
| 04a v1 | Window and lettering · Four scene palettes | [Review files and checks](#interface-04a-v1) | Designer liked the styling and requested removal of the damage caption and outer gap | Isolated mock-up |
| 04a v2 | Four full-height panel layouts · D in four settings | [Review files and checks](#interface-04a-v2) | Designer likes D and requested background comparisons | Isolated mock-up |
| 04a v3 | Design D · Five background materials and original | [Review files and checks](#interface-04a-v3) | Designer likes D4 and requested a closer match to the sprites | Isolated mock-up |
| 04a v4 | Book Leather · D4 and three refinements | [Review files and checks](#interface-04a-v4) | Designer likes D4C and requested another pass on the material’s pixel density | Isolated mock-up |
| 04a v5 | D4C · Original and reconstructed leather | [Review files and checks](#interface-04a-v5) | Designer found the material too finely detailed beside the characters | Isolated mock-up |
| 04a v6 | D4C · Three material studies on the Fire Bolt section | [Review files and checks](#interface-04a-v6) | Designer requested full panels for B and C alongside D4C | Isolated mock-up |
| 04a v7 | Original D4C · Full panels B and C | [Review files and checks](#interface-04a-v7) | Designer prefers B for its pixel scale and wants the rest of the interface to match | Isolated mock-up |
| 04a v8 | B · Combat interface in brass and bronze | [Review files and checks](#interface-04a-v8) | Designer likes B1 Brass and requested the other three battlefield palettes | Isolated mock-up |
| 04a v9 | B1 · Adaptive battlefield colors | [Review files and checks](#interface-04a-v9) | Designer likes the palettes and requested removal of the blobs on the targeting corners | Isolated mock-up |
| 04a v10 | B1 · Square targeting corners | [Review files and checks](#interface-04a-v10) | Designer likes the shape but wants more pixel art detail | Isolated mock-up |
| 04a v11 | B1 · Brass targeting corners | [Review files and checks](#interface-04a-v11) | Designer approved A · Fine Brass | Combat interface reference only |
| 04b v1 | Crowded Zones, target selection and Reactions | [Review files and checks](#interface-04b-v1) | Designer approved | Combat interaction reference only |
| 04b v2 | Battle Log, Skill details and Tag rules | [Review files and checks](#interface-04b-v2) | Designer requested Move, End Turn and a side panel Battle Log | Superseded by v3 |
| 04b v3 | Turn controls and Battle Log placement | [Review files and checks](#interface-04b-v3) | Designer approved | Combat interface reference only |
| 04c v1 | Title screen and wordmark · A, B and C | [Review files and checks](#interface-04c-v1) | Designer chose B for refinement and requested a closer style match | Concepts only |
| 04c v2 | The Hollow Gate · Twin Flames entrance and wordmark | [Review files and checks](#interface-04c-v2) | Designer prefers B5 Leather Menu, requested right alignment and less detailed art | Mock-ups only |
| 04c v3 | B6 · Right panel and gate at two pixel densities | [Review files and checks](#interface-04c-v3) | Designer requested a fresh subject and layout | Superseded |
| 04c v4 | The Crossing · The Atlas | [Review files and checks](#interface-04c-v4) | Designer chose The Crossing and requested the menu beneath the full title without Press Start | Superseded |
| 04c v5 | The Crossing · Main menu | [Review files and checks](#interface-04c-v5) | Designer approved | Title screen reference only |
| Launcher Study 01 | The Crossing · Full Title · Star & M | [Comparison and checks](#launcher-study-01) | Designer approved B · Full Title | PWA launcher only |
| Favicon Study 01 | Golden M · Winged Star · The Crossing | [Comparison and checks](#favicon-study-01) | Designer approved 01 · Golden M | Browser favicon only |
| 04d-A v1 | P17–P24 · poses and headshots | [Sheet A and checks](#batch-04d-v1) | All eight approved | Pending playable rebuild |
| 04d-B v1 | P25–P32 · poses and headshots | [Sheet B and checks](#batch-04d-v1) | All eight approved | Pending playable rebuild |
| 04d-C v1 | P33–P40 · poses and headshots | [Sheet C and checks](#batch-04d-v1) | All eight approved | Pending playable rebuild |
| 04d-D v1 | P41–P48 · poses and headshots | [Sheet D and checks](#batch-04d-v1) | All eight approved | Pending playable rebuild |
| 04d-E v1 | P49–P56 · poses and headshots | [Sheet E and checks](#batch-04d-v1) | All eight approved | Pending playable rebuild |
| 04d-F v1 | P57–P64 · poses and headshots | [Sheet F and checks](#batch-04d-v1) | All eight approved | Pending playable rebuild |
| 04d-UI v1 | Gallery, Riverside, Catalog and Rolled Builds | [Previews and checks](#batch-04d-v1) | Gallery A with reminder removed and Rolled Builds approved | Pending playable rebuild |
| 04d-UI v2 | Begin Journey · Side Panel, Compact Window, Wide View | [Three layouts and checks](#batch-04d-v2) | Wide View selected for revision | Review only |
| 04d-UI v3 | Begin Journey · Wide View | [Frame comparison and checks](#batch-04d-v3) | Superseded by v4 | Review only |
| 04d-UI v4 | Riverside Plaza · Universal Skills on both screens | [Layouts and checks](#batch-04d-v4) | Superseded by v5 | Review only |
| 04d-UI v5 | Riverside Plaza · corrected AP strip and Universal Skills | [Approved files and checks](#batch-04d-v5) | Approved layout · AP preview superseded | Pending playable rebuild |
| 04d-UI v6 | Begin Journey · starting Wealth | [Revision and checks](#batch-04d-v6) | Designer approved | Pending playable rebuild |
| 04e v1 | Party, Skills, Flaws and equipment | [Screens and checks](#batch-04e-v1) | Designer approved | Pending playable rebuild |
| 04f v1 | Settings, Saves and Recovery | [Screens and checks](#batch-04f-v1) | Superseded by v2 | Review only |
| 04f v2 | Right-side Journey picker, save tools and Settings | [Screens and checks](#batch-04f-v2) | Approved with one text removal | Review only |
| 04f v3 | Settings, Saves and Recovery | [Approved references](#batch-04f-v3) | 22 retained, two prompts retired | Pending playable rebuild |
| 04f v4 | New Journey and Continue | [Connected preview](#batch-04f-v4) | Designer approved | Pending playable rebuild |
| 05 v1 | Combat feedback | [Movement and exclusions](#batch-05-v1) | Movement approved · symbols and effects retired | Pending playable rebuild |
| 06a v1 | Postmaster, Ibis Gryphon, Geode Scarab and teapot family | [Approved subset](#batch-06a-v1) | Six approved with portraits. A2 and A3 retired. | Pending playable rebuild |
| 06b v1 | Creature palettes and direct headshots | [Workflow, options and checks](#batch-06b-v1) | Superseded | Isolated preview |
| 06b v2 | Corrected creature palettes and headshots | [Pixel review and regressions](#batch-06b-v2) | Superseded | Isolated preview |
| 06b v3 | Eight creature palettes and direct headshots | [Material corrections and tests](#batch-06b-v3) | Superseded | Isolated preview |
| 06b v4 | Eight creature palettes and direct headshots | [Neck, scarf and feather boundaries](#batch-06b-v4) | Closed without approval | Study only |
| 06b v5 | Eight more creature palettes and direct headshots | [Four new material maps](#batch-06b-v5) | Closed without approval | Study only |
| 06c v1 | Six locations, cast and B1 panels | [Battlefield coverage](#batch-06c-v1) | Superseded | Isolated preview |
| 06c v2 | Bellwater Causeway W9 and Ember Foundry E5 | [Revised outdoor fields](#batch-06c-v2) | Superseded | Isolated preview |
| 06c v3 | Bellwater Causeway W13 and Ember Foundry E7 | [Far bank and brick courtyard](#batch-06c-v3) | Ember Foundry E7 approved only | Bellwater restarted |
| 06c v4 | Bellwater Causeway · three new compositions | [Crossing, weir and lights](#batch-06c-v4) | C dropped | A and B continued to v5 |
| 06c v5 | Ferry Crossing W17 and Autumn Weir W18 | [Adaptive B1 palettes](#batch-06c-v5) | Both fields and palettes approved | Documentation only |
| 06c v6 | Location assignments and one to eight occupants | [All seven fields](#batch-06c-v6) | Location selection and formations approved | Documentation only |
| 07a v1 | Windmill Hills terrain and route map | [Crossing, junction and riverbend](#batch-07a-v1) | Terrain and route map approved as shown in v4 | Documentation only |
| 07a v2 | Small, mature and large trees | [Matched routes and visibility](#batch-07a-v2) | Mixed sizes and fade rejected | Isolated preview |
| 07a v3 | Uniform tree size without fading | [128, 160 and 192 px](#batch-07a-v3) | B selected for refinement | Isolated preview |
| 07a v4 | Roadside tree placement | [Road clearance and route checks](#batch-07a-v4) | Uniform B trees and refined placement approved | Documentation only |
| 07b v1 | Two towns, two dungeon entrances and four landmarks | [Windmill Hills locations](#batch-07b-v1) | Scale under review in v2 | Isolated preview |
| 07b v2 | Bellwater, Flooded Belfry and Moon Orchard | [Size and detail comparison](#batch-07b-v2) | B preferred for refinement. A oversimplified. | Isolated preview |
| 07b v3 | Bellwater, Flooded Belfry and Moon Orchard at B scale | [Contours and full redraws](#batch-07b-v3) | B2 chosen for the full study | Isolated preview |
| 07b v4 | All eight Windmill Hills locations | [B2 on the map](#batch-07b-v4) | Revisions requested | Isolated preview |
| 07b v5 | Five location revisions and four waterway studies | [Drawing and terrain comparisons](#batch-07b-v5) | All eight locations and four waterway treatments approved | Documentation only |
| 07c v1 | Windmill Hills travel and optional encounters | [Enemy placement, route map and controls](#batch-07c-v1) | Superseded after feedback | Isolated preview |
| 07c v2 | Close approaches, movement, depth and private Enemy builds | [Travel revision](#batch-07c-v2) | Approved without visit tracking | Pending playable rebuild |
| 07c v3 | Automatic landmark discovery | [Behavior check](#batch-07c-v3) | Retired during 09d | History only |
| 07c v4 | Overworld movement and collisions | [Four-way reference](#batch-07c-v4) | Four-way movement approved | Pending playable rebuild |
| 08a v1 | Bellwater entrance, Rowan placement and town menu | [Town study](#batch-08a-v1) | Menu retained · artwork superseded | Isolated preview only |
| 08a v2 | Bellwater waterfront at battlefield scale, same menu and Rowan | [Native comparison](#batch-08a-v2) | Retired · do not use | Isolated preview only |
| 08a F1 | Bellwater Waterfront · battlefield comparison with identical formations | [Placement review](#batch-08a-f1) | Rejected · do not use | Isolated preview only |
| 08a v3 | Bellwater town entrance · Market Lane, Bell Inn, Bell Steps | [Town comparison](#batch-08a-v3) | C approved · original A and B excluded | Pending playable rebuild |
| 08a v4 | Market Lane · revised stall and street props | [Scale comparison](#batch-08a-v4) | Scale retained · lighting superseded | Isolated preview only |
| 08a v5 | Market Lane · corrected daylight | [Lighting comparison](#batch-08a-v5) | Approved · location unassigned | Pending playable rebuild |
| 08b v1 | Mill Town · Mill Yard, Millrace Walk, Baker’s Bend | [Town comparison](#batch-08b-v1) | A preferred · framing under revision | Isolated preview only |
| 08b v2 | Mill Yard · A2 wider view and revised placement | [Framing comparison](#batch-08b-v2) | Scale retained · tree and surface detail under revision | Isolated preview only |
| 08b v3 | Mill Yard · A3 Broad and Weathered | [Material comparison](#batch-08b-v3) | A3 Weathered approved · Broad excluded | Pending playable rebuild |
| 08c v1 | Bellwater and Mill Town · Rest and Party | [Rooms and navigation](#batch-08c-v1) | Rest approved · Party superseded by v2 | Pending playable rebuild |
| 08c v2 | Party in each town’s Rest scene | [Inn backdrop study](#batch-08c-v2) | Layout approved · Art superseded by 08d v5 | Pending playable rebuild |
| 08d v1 | Bellwater and Mill Town · Markets | [Two shopkeepers and trading](#batch-08d-v1) | Superseded by v2 | Isolated preview only |
| 08d v2 | Both Markets · Shopkeeper correction and player placement | [Town, Rest and Market comparison](#batch-08d-v2) | Superseded by v3 | Isolated preview only |
| 08d v3 | Bellwater and Mill Town · Rest and Market | [Four room redraws](#batch-08d-v3) | Superseded by v4 | Isolated preview only |
| 08d v4 | Both inns and Markets · Outline weight | [Linework comparison](#batch-08d-v4) | Superseded by v5 | Isolated preview only |
| 08d v5 | Both inns and Markets · Narrower contours | [Native line widths](#batch-08d-v5) | Cast and UI approved · Lighting updated in 08g | Pending playable rebuild |
| 08e v1 | Bellwater and Mill Town · Fusion | [Artisans and decisions](#batch-08e-v1) | Superseded by v7 | Historical study |
| 08d v6 · 08e v2 | Two Markets and two Fusion workshops | [Interior scale comparison](#town-scale-08d-v6-and-08e-v2) | Scale accepted · Drawings superseded | Isolated preview only |
| 08d v7 · 08e v3 | Four new rooms | [Markets and workshops](#town-interiors-08d-v7-and-08e-v3) | Approval withheld | Isolated preview only |
| 08d v8 | Bellwater Market | [Market and inn comparison](#batch-08d-v8) | Superseded by v9 | Isolated preview only |
| 08d v9 | Bellwater Market | [Open floor and smaller goods](#batch-08d-v9) | Superseded by v10 | Isolated preview only |
| 08d v10 | Bellwater Market | [Fuller shelves](#batch-08d-v10) | Superseded by v11 | Isolated preview only |
| 08d v11 | Bellwater Market | [Right corner post](#batch-08d-v11) | Composition approved · Lighting updated in [08g](#batch-08g-v1) | Pending playable rebuild |
| 08d v12 | Mill Town Market | [Mill Town inn and Market](#batch-08d-v12) | Superseded by v13 | Isolated preview only |
| 08d v13 | Mill Town Market | [Counter perspective](#batch-08d-v13) | Rejected | Isolated preview only |
| 08d v14 | Mill Town Market | [Counter angles](#batch-08d-v14) | Both angles rejected | Isolated preview only |
| 08d v15 | Mill Town Market | [Open floor](#batch-08d-v15) | Composition approved · Lighting updated in [08g](#batch-08g-v1) | Pending playable rebuild |
| 08e v4 | Bellwater Fusion workshop | [Curtains](#batch-08e-v4) | Composition approved · Lighting updated in [08g](#batch-08g-v1) | Pending playable rebuild |
| 08e v5 | Mill Town Fusion workshop | [Millwright](#batch-08e-v5) | Superseded by Green Oak | Historical study |
| 08e v6 | Mill Town Fusion workshop | [Green Oak](#batch-08e-v6) | Composition approved · Lighting updated in [08g](#batch-08g-v1) | Pending playable rebuild |
| 08e v7 | Bellwater and Mill Town · Fusion | [Artisans, headshots and Fusion screens](#batch-08e-v7) | Approved | Pending playable rebuild |
| 08f v1 | Bellwater and Mill Town · Personal Flaws | [Herbalists, rooms and Flaw decisions](#batch-08f-v1) | Approved · Lighting updated in [08g](#batch-08g-v1) | Pending playable rebuild |
| 08g v1 | Bellwater and Mill Town · Daylight | [Eight service interiors](#batch-08g-v1) | Approved · Location lighting standard | Pending playable rebuild |
| 08h v1 | Training, Skill Improvement, Evolution and Rewards | [Twelve Journey examples](#batch-08h-v1) | Approved · [Portrait review](#portrait-placement-review) | Pending playable rebuild |
| 08i v1 | Portrait frames and crop consistency | [Placement checks](#batch-08i-v1) | Superseded by v2 | Isolated |
| 08i v2 | Local portrait colors | [Palette and placement checks](#batch-08i-v2) | Approved | Pending playable rebuild |
| 08i v3 | Adaptive controls and player portraits in services | [Color and identity checks](#batch-08i-v3) | Approved | Pending playable rebuild |
| 09a v1 | Flooded Belfry exploration and object states | [Moonlit floor checks](#batch-09a-v1) | Superseded by v2 | Isolated |
| 09a v2 | Flooded Belfry lighting, crossing and object revisions | [Chest and terrain checks](#batch-09a-v2) | Superseded by v3 | Isolated |
| 09a v3 | Wall ends, object depth, movement and Toll Gallery | [Access and input checks](#batch-09a-v3) | Approved | Pending playable rebuild |
| 09b v1 | Ordinary Belfry lighting, stairs, traders, secrets and goals | [Three-floor checks](#batch-09b-v1) | Approved | Pending playable rebuild |
| 09c v1 | Sunken Kiln exploration, crossings and goals | [Four-floor checks](#batch-09c-v1) | Approved | Pending playable rebuild |
| 09 Water v1 | Continuous water and Space input in all three studies | [Water and input checks](#batch-09-water-v1) | Approved | Pending playable rebuild |
| 09d v1 | Journal, Downtime, return and Defeat | [Expedition screens](#batch-09d-v1) | Superseded by v2 | Isolated |
| 09d v2 | Expedition Journal and useful Downtime choices | [Choice and storage checks](#batch-09d-v2) | Approved | Pending playable rebuild |
| 10a v1 | Bellwater, combat and six sound effects | [Listening room and export checks](#batch-10a-v1) | Music approved, effects superseded | Music pending playable rebuild |
| 10a v2 | Six effects in Crystal and Pulse | [Cue comparisons](#batch-10a-v2) | B · Pulse approved for all six | Pending playable rebuild |
| 10b v1 | Overworld, Flooded Belfry and Sunken Kiln music | [Three loop checks](#batch-10b-v1) | Approved | Pending playable rebuild |
| UI v1 | Post-10b interface corrections | [Interface studies](#ui-consistency-v1) | Superseded by v2 | Isolated |
| UI v2 | Status bar and panel alignment | [Alignment studies](#ui-consistency-v2) | Approved | Pending playable rebuild |
| 10c v1 | Boss music, combat introduction, victory and dungeon completion | [Music and transition checks](#batch-10c-v1) | Approved | Pending playable rebuild |

### Batch 10c v1

**Approved.** The [submission](visual/batch-10c-v1.sha256) includes the [four approved WAV masters and their sources](visual/approved/music-10c-v1/SHA256SUMS). The pieces are *Warden of the Deep* (84 s), *To Arms* (1.45 s), *Victory* (3.72 s) and *Dungeon Clear* (7.85 s). See the [review plan](visual/review/audio-10c-v1/plan.md) and [listening guide](visual/review/audio-10c-v1/Read-Me.txt). Start regular or Boss music 1.125 seconds into *To Arms*. Loop only the battle track. Play *Dungeon Clear* alone when the fight completes the dungeon and *Victory* for other wins. The listening demos remain review material.

1. **Source.** The four masters measured −16.8 to −16.7 LUFS and peaked at or below −6.3 dBTP. The mono fold changed RMS level by at most 0.17 dB. All three short cues begin and end at zero.
2. **Context.** Compared both battle tracks alone and after the entry cue. Each matched its expected samples over five cycles. Both ending cues remained intact after combat. All six Pulse effects together on the Boss entrance peaked at −2.01 dBFS through the review mixer. Tested keyboard, pointer and touch in offline Chromium on desktop and three simulated phone layouts.
3. **Exports.** Rebuilt all four WAVs byte for byte, decoded five MP3s and the 57-second video, and checked the embedded audio and three UI Revision 2 stills. Verified the ZIP and 19 file hashes. Browser tests supplied the HTML in memory. Physical speaker balance and longer listening remain open. No integration or deployment.

### UI consistency v2

**Approved.** Verified all 76 files against the [UI Revision 2 manifest](visual/review/ui-v2/SHA256SUMS). Use the [approved spacing](visual/review/ui-v2/plan.md) for the playable rebuild. This revision corrects the offset between the leather and the side panel. Long names wrap inside the header. The combat diamonds retain their original pixels.

1. **Visual review.** Compared the marked strips with v1. Rechecked selected targets, dividers, map borders, movement controls, long names and service rows. Checked the assembled cards across all seven palettes.
2. **Pixel checks.** Verified 47 status rows and 14 comparisons covering the selected target border, combat diamonds, service frames and the approved Rowan crop. A button rectangle alone could not detect an interrupted frame.
3. **Browser and export checks.** Sampled 969 screens and 6,061 control rectangles. All 130 viewport checks and six touch paths passed. Verified ten study links, 58 native captures and six comparison sheets. Offline Chromium used emulated mobile devices. No integration or deployment.

### UI consistency v1

**Superseded by v2.** The [ten studies](visual/review/ui-v1/SHA256SUMS) preserve the approved art and the separate Batch 10b submission. See the [review plan and reproduction steps](visual/review/ui-v1/plan.md).

1. **Layout.** Inset the wound and Wealth strip, separate the amount at risk, and check names and large totals. Page Party, Rest, Market, Downtime, Recovery and Skill details when their contents exceed the space available. Inspect the side panels and expanded lists with the normal and enlarged rosters.
2. **Input.** Check initial keyboard focus, Combat Zone movement, compact tap areas and landscape sizing. The final offline Chromium run sampled 955 screens and 5,960 control rectangles. No measured control overlapped another, exceeded the canvas or fell below 48 × 48 native pixels. All 130 viewport checks and six touch paths passed. Mobile devices were simulated.
3. **Delivery.** Confirm all 43 captures are opaque 960 × 540 frames. Check every comparison pixel against those frames. Verify ten links from the index and browser Back using offline responses. Physical devices, direct file opening and integration remain unverified.

### Batch 10b v1

**Approved.** The [submission](visual/batch-10b-v1.sha256) includes all three [approved WAV masters and sources](visual/approved/music-10b-v1/SHA256SUMS). *Beyond the Mill Road* (80 s) sets Bellwater’s four notes to a traveling rhythm. *Bells Below the Tide* (72 s) gives the Flooded Belfry a slower triple meter. *Embers Under Stone* (76.8 s) groups the Kiln’s eighth notes in threes, threes and twos. The listening room includes the two approved 10a references and optional Pulse cues.

1. **Source.** Rebuilt all three masters byte for byte. Their integrated loudness matches 10a at −16.7 LUFS. Five uninterrupted plays of each loop in Chromium’s 32 kHz offline audio renderer matched the repeated PCM exactly.
2. **Context.** Checked all five tracks with keyboard, pointer and touch, including seeking, switching, mute and loop joins. All 15 views matched the approved stills at integer scales across desktop and two simulated phones. Layering all six Pulse cues at maximum volume peaked at −2.01 dBFS or lower.
3. **Exports.** Verified 17 files, decoded the MP3s and 53.2-second video, and compared the player’s five lossless tracks and six effects with their source files. Offline tests supplied the HTML in memory. Physical speaker balance and listening fatigue remain open. No game integration or deployment.

### Batch 10a v2

**B · Pulse approved for all six cues.** Use the [six Pulse WAVs](visual/approved/pulse-10a-v2/SHA256SUMS) for Selection, Confirm, Back, Impact, Defend and Recovery. The [review package](visual/batch-10a-v2.sha256) also contains A · Crystal and comparisons with v1. Neither alternative is approved. The archived synthesis source can render both sets, so use only the listed `Effects/B/` masters for the playable rebuild.

1. **Source.** Synthesized and independently rebuilt all twelve WAVs byte for byte. Impact reaches 5% of total energy in 10 ms for Crystal and 3 ms for Pulse, compared with 105 ms in v1. Re-rendered Pulse alone at approval and verified all six outputs against the review ZIP and archived masters. Both music masters retain their approved hashes.
2. **Context.** Checked rapid selections and all six sounds together over both tracks. Peak output reached −1.59 dBFS in the loudest full-volume player test. Verified all 18 cue controls, visible labels, mute and switching sets during playback in offline Chromium on two desktop and two simulated phone layouts. Both approved stills matched at integer scales.
3. **Exports.** Verified 24 files and decoded all four MP3s and the MP4. Mono conversion changed the RMS of each new cue by at most 0.06 dB. Physical speakers, headphones and listening fatigue still need human assessment.

### Batch 10a v1

**Music approved.** The [two approved masters and render sources](visual/approved/music-10a-v1/SHA256SUMS) match the [v1 submission](visual/batch-10a-v1.sha256). Bellwater’s *The Ferryman’s Morning* introduces D–E–F♯–A in 6/8. *Steel on the Water* shifts to D–E–F–A in 4/4. The designer found the six effects lacked the retro JRPG feel. Exclude v1 Selection, Confirm, Back, Impact, Defend and Recovery from the game. No integration or publication.

1. **Source.** Rebuilt the eight original 32 kHz stereo masters byte for byte from the scores and synthesizer. Both songs measured −16.7 LUFS. Five consecutive plays per song in Chromium’s offline audio renderer matched the repeated PCM exactly.
2. **Context.** The 49.6-second mix uses scripted cues over approved Bellwater and Riverside Plaza stills. Checked keyboard, pointer, touch, independent levels, mute and visible cues. With every cue triggered together at maximum settings, the highest measured output was −1.82 dBFS.
3. **Exports.** Verified 23 files, decoded the listening copies and matched the embedded WAVs. Both stills matched at integer scales across two desktop and two simulated phone layouts. Managed Chromium blocked direct file navigation, so the offline test loaded the exported HTML from memory. Mono and filtered playback were simulated. Physical speakers, headphone balance and listening fatigue remain open.

### Batch 09d v2

**Approved.** Use the [five review sheets and both viewer scripts](visual/approved/expedition-09d-v2/SHA256SUMS) as references for the playable rebuild. Both [offline studies](visual/batch-09d-v2.sha256) keep the Journal local to the Expedition. The Bestiary is the only collection. It belongs to the Journey Menu and is outside these combat-free studies. The 8.5 build remains a notice.

1. **Visuals.** Checked the Journal and Recovery cards in both palettes. The Journal shows Wealth at risk. Recovery previews show the resulting Damage Value and Defeat Threshold. Compared 21 native and enlarged crops against their source pixels.
2. **Behavior.** Removed the AP waiver from Downtime and hid Double Degrees when the extra Degrees change nothing. Checked both choices on 94 Damage Value and Advantage alone on 20. Hid Rest without wounds or removable Fatigue. Verified distinct creature names survive a local database reload without room names, Tags or achievements. Landmark stories leave the saved Journey unchanged.
3. **Exports.** Verified 59 files and 109 offline presets. All 42 new frames and six desktop and simulated phone captures matched at integer scales. Tested keyboard, pointer, touch, both returns and both Defeat outcomes. Physical phones remain untested.

### Batch 09d v1

**Superseded by v2.** The [offline studies](visual/batch-09d-v1.sha256) each include 21 new presets. Journal opens at the stairs. Downtime and Rest at Risk stage wounds, Pip, three additional Skills and 13 Wealth in earnings. Discoveries last for the selected preset. Combat, save persistence and onward town screens are outside this review.

1. **Visuals.** Checked both location palettes at 1× and 2× with the approved water, Rowan, headshot and panel materials. Moved room labels clear of map markers and kept the leather seams clear of headings. Compared all 22 review sheet crops to their source pixels.
2. **Decisions.** Tested separate activities, all Critical Success options, Charges, wounded targets, activated Regenerate, marks and the three-scene limit. Tested physical exit before and after completion, forfeiture on Consequence and both backing out of and confirming Death. The Journey engine resolved the outcomes. All 22 dungeon, Downtime and Journey tests passed.
3. **Exports.** Verified all 59 files, loaded 109 presets offline and matched all 42 new frames. Keyboard, held Space, pointer, touch and portrait pause passed. Six Chromium captures matched the native screen pixel for pixel at 1× or 2×. Phone checks used emulation. Physical device testing remains pending.

### Batch 09 Water v1

**Approved.** Use the [continuous surfaces, local reflections and updated controls](visual/approved/dungeon-water-v1/SHA256SUMS) in place of the original 09a–c water tiles and input. The [archive manifest](visual/batch-09-water-v1.sha256) identifies the offline studies. The views open at West Spout in the Kiln and on the west banks in both Belfry studies. Select Brass Key to try Space.

1. **Surface and light.** Used the approved 09c upper water as a native sample. Matched ripple shapes along irregular boundaries, kept separate palettes and reflected light, and compared at 1× and 2× with Rowan and the F3 and K3 scenes. The previous vertical joins had 7.42 times the average adjacent blue-channel difference in the Belfry and 2.77 times in the Kiln. Those positions now measure 1.00 and 0.98 times the mean.
2. **Placement and controls.** Compared 96 camera shifts on eight floors and checked 194 waterside placements in both drainage states. No drift or clipped props. Tested Space on press, hold, release, dismissal, stairs, results and trader details. Verified that backing out spends nothing and that E, Enter, Escape, mouse and touch still work.
3. **Offline export.** All 50 files verified. Both surfaces rebuilt byte for byte. Loaded 93 presets from the exported studies and matched 19 captured frames. Nine desktop and emulated phone captures matched the native canvas at integer scales. The studies use a full 4160 × 2304 water surface for comparison (36.6 MiB decoded as RGBA). Check memory on physical phones and use smaller sections as needed during the playable rebuild.

### Batch 09c v1

**Approved.** Preserve the [reviewed artwork, geometry and comparisons](visual/approved/kiln-09c-v1/SHA256SUMS). The [offline study](visual/batch-09c-v1.sha256) uses Journey seeds 9446 (two floors, relic), 649 (guardian seal) and 1267 (bell). As in 09b, the review adjusts corridors and chest placement to test blocked paths. It uses stationary Kiln Crab and Kiln Newt examples and stages the guardian victory. Combat, full Journal, Downtime and town travel remain separate. The water revision uses the upper Kiln water as its reference.

1. **Art and depth.** Compared the kiln, basalt, water, paving and adaptive controls with K3, the approved cast and 08i v3. Reviewed object pairs at 2×. Revised repeating cavern joints, mooring placement and wheel clearance. Checked binary alpha and ten cases of Rowan walking behind and in front of objects. All 56 water props stayed intact in both drainage states.
2. **Routes and state.** Checked 1,488,096 directional steps across four floors before and after drainage. Each optional room required its wheel. Tested keys, both stair directions, searched objects, purchases, chest persistence and the three goals. The 17 existing world and dungeon tests also passed.
3. **Input and export.** Tested first key, mouse, touch, rotation and undersized windows in offline Chromium. Nine desktop and emulated phone captures matched native pixels at 1× or 2×. Checked 33 crops on six sheets and verified all 116 files after unpacking. All 40 exported presets matched their captured frames. Physical phones and integrated gameplay remain untested.

### Batch 09b v1

**Approved.** Preserve the [reviewed artwork, geometry and comparisons](visual/approved/belfry-09b-v1/SHA256SUMS) for the playable rebuild. The [94-file manifest](visual/batch-09b-v1.sha256) identifies the offline study. Seed 5334 spans two floors with a relic. Seed 1266 has a guardian seal. These examples adapt the generated corridors to isolate one chest room per floor, using the 09a v3 approach. The study holds Enemies still and stages a guardian victory. Combat, full Journal, Downtime and town travel remain outside the review.

1. **Art and depth.** Compared the approved native cast, 09a masonry and F3 lighting with the new objects at 1× and 2×. Adjusted trader spacing and button text, kept multiword Tags together and closed two stray pixel gaps. Checked binary opacity. All seven tested objects occlude Rowan from behind and leave all 4,399 player pixels visible in front. All 88 pillars and nine windows remained intact in both water states.
2. **Travel and interactions.** Extended the terrain buffer after detecting an exposed edge on floor one. Checked every reachable foot position and four-way step. Chimeworks, North Weir and Echo Hall become reachable only after drainage. Tested a continuous round trip with independent keys, loot and water levels, persisting purchases and unlocked stairs. Verified both goals, the guardian gate and one-time payouts. Both traders use the shared roster and their seeded stock.
3. **Input and export.** Tested first key, mouse, touch, rotation and undersized windows offline in Chromium. Nine desktop and emulated phone captures matched at integer scale. Verified the ZIP, checksums and all 24 extracted interactive scenes against their PNGs. Chromium used the exported HTML contents. Physical devices and live gameplay remain untested.

### Batch 09a v3

**Approved.** The [97-file manifest](visual/batch-09a-v3.sha256) identifies the offline revision for seed 38351. Keep the [approved artwork, geometry, review scripts and comparisons](visual/approved/belfry-09a-v3/SHA256SUMS) as rebuild references. The [Sluice Wheel opens the only entrance to Toll Gallery](visual/approved/belfry-09a-v3/04-Toll-Gallery.png), which holds the optional chest. The room assignment is specific to this example. Apply the [blocked-path rule](GENERATION.md) to generated layouts. Omit the review toolbar and Footprints overlay from gameplay. Integration and live testing remain pending.

1. **Art.** Checked all six wall ends, corner stones, the footing at the waterline and the F3 comparison at native and enlarged sizes. Verified unchanged source artwork, 38 pillars and three windows in both water states. Pixel checks confirmed that the arch, chest, wheel and Clock Owl occlude Rowan from behind and leave all 4,399 opaque player pixels visible in front.
2. **Layout and actions.** Tested a 25 × 13 foot area on the four-way 8 × 8 movement grid. All 40,384 reachable positions before drainage exclude Toll Gallery. Afterward 47,108 positions are reachable. Followed a continuous route through the wheel, chest, key, bell and exit. Used objects remain solid. The Footprints toggle is for review only.
3. **Files and input.** Verified first keyboard input at launch, on reset and after switching scenes. Tested routed walks, keyboard, mouse, touch and orientation. Fixed tapping a visible bank before the map revealed it. Nine desktop and emulated landscape phone captures matched at integer scale. Checked the extracted archive. Chromium loaded the HTML content offline because managed browser policy blocked direct file navigation. Physical devices, other floors and live gameplay remain untested.

### Batch 09a v2

**Superseded by v3.** The [91-file manifest](visual/batch-09a-v2.sha256) identifies the offline study of the same six rooms on seed 38351. This version placed the chest in Vesper Court and permitted a dry bypass.

1. **Art.** Compared the stone, water and cast with the eight official characters and Flooded Belfry F3 at 1× and 2×. Removed decorative floor lines and translucent lighting. The open chest has a raised lid, two hinges and a recessed compartment. Both states share a 67-pixel footprint. The turned Sluice Wheel and Town Lift have dedicated drawings.
2. **Layout and actions.** Drew both water states beneath the same architecture. All 521,212 opaque pixels of 38 pillars and three windows matched their sources in each state. Checked scrolling and the four crossing pillars in the final frames. Shifted the chest eight pixels right and the wheel six left inside their cells to clear Rowan. All opaque pixels of both objects remained visible in the before and after examples. Rechecked movement, drainage, rewards and both incomplete bell conditions.
3. **Exports.** Checked 22 PNG inputs, 34 full frames, 19 headshots and the comparison crops. Nine offline Chromium captures matched at integer scale across desktop and emulated landscape phones, including touch opening the chest at both phone densities. Verified every extracted file against the manifest. Physical phones, other floors and live gameplay remain untested.

### Batch 09a v1

**Superseded by v2.** The first review missed distracting linework, fading, clipped pillars and an unclear open chest. The [79-file manifest](visual/batch-09a-v1.sha256) identifies the original isolated study. First visit, seed 38351, draft index 0. The single moonlit floor has six rooms and the bell goal. The temporary Party and Journal summaries provide context.

1. **Art.** Compared the new sprites and materials with the eight official stances and [Flooded Belfry F3](visual/approved/environments/flooded-belfry-F3.png) at 1× and 2×. Refined the key teeth, pedestal, chest interior, wheel latch, chain and lift. Checked the Town Exit above and below Rowan and the two approved Enemy stances near objects.
2. **Layout and actions.** Used the existing dungeon generator and commands. Checked camera bounds on the 785 reachable cells after drainage and exercised 108 distinct positions in offline Chromium. The wheel opens exactly nine cells. Verified the flooded route, dry route, chest and both incomplete bell conditions. The Clock Owl and Candle Sexton stay on the two spawn cells. Combat and the return to town stop at review messages.
3. **Exports.** Checked 18 PNG inputs, 34 full frames, 19 exploration headshots and the review board crops. Desktop at 1366×768 and 2048×1152 and emulated landscape at 844×390 with device pixel ratios 2 and 3 reproduced the native frame at 1× and 2× without pixel differences. Tested touch, keyboard, routed walks and input suspension. Verified the extracted archive. Physical phones, other seeds and live gameplay remain untested.

### Batch 08i v3

**Approved.** The [83-file manifest](visual/batch-08i-v3.sha256) identifies the reviewed revision. Apply the [shared interface color rules](ASSETS.md#interface-colors) to all seven themes. Market, Fusion and Personal Flaws show the current player in the Wealth header and the assigned resident in the room. Keep v2 geometry and backing shades. Use v3 for accents and service headers wherever earlier examples differ. The offline previews remain separate from gameplay.

1. **Color and role review.** Matched decorative diamonds and player trim across the panels. Compared four additional bright pairs for each disputed location. Selected golden olive for Autumn Weir and rose copper for Ember Foundry. Lifted Windmill Hills, Flooded Belfry, Sunken Kiln and Ferry Crossing against their portrait backings. Riverside keeps its original pair. Found separate service colors, brass-only selections and two theme-dependent status markers. Skill and Tag AP and the pending Reaction in the Battle Log now use the fixed action colors.
2. **Pixel review.** Compared 13 states in each of seven themes against v2 and substituted test colors to locate every use of the jewel pair and player trim. Changes stayed within those elements and the intended status markers. Checked all 72 player crops on both service themes. Swapped five models in three services across two towns, checking that the standing player and headshot change together while the resident stays in place.
3. **Screen review.** Checked 24 progression views, Party, transfer dialogs, travel, crowded formations and service headers. Verified integer scaling pixel by pixel on 40 desktop and emulated landscape phone captures. Physical phones and live gameplay remain outside this isolated review.

### Batch 08i v2

**Approved.** The [review package](visual/batch-08i-v2.sha256) keeps v1 geometry and applies the [local color standard](ASSETS.md#headshot-standard). The earlier audit matched Windmill Hills against Goldfield’s portrait colors and missed the incorrect teal backing. Compare the source crop and the interface palette independently.

- The active panel selects the rim and two backing shades. Windmill Hills used green (#61984D, #192829, #33483A) in v2. [Version 3](#batch-08i-v3) brightens the trim to #70AD55. Model, facing and crop coordinates have no effect on that choice. Brass and the red Enemy cue remain shared.
- The corrected revision changes 54 placements in 44 native screens and seven more on three comparison sheets. Checked all 301 full native placements and 14 supplemental placements. No sprite pixels, positioning or unrelated UI pixels changed from v1.
- Switched through seven themes in offline Chromium, including duels and Battle Logs. Rechecked travel, service and progression previews. In the interactive Party review, changed the Mill Town Skill, recipient and transfer backings to local green. Bellwater remained pixel-identical in those views. Keep the original approval sets intact. Use the v2 geometry with [v3 colors](#batch-08i-v3) when rebuilding their interfaces.

### Batch 08i v1

**Geometry retained in [v2](#batch-08i-v2).** The [first review package](visual/batch-08i-v1.sha256) applies the [headshot standard](ASSETS.md#headshot-standard). The original approvals and the published playtest remain unchanged.

- Rebuilt 85 service and progression portraits with a 72×72 Party frame. Rest now shares the x = 702 art anchor. Checked four additional exposed Market headers under purchase and sale dialogs.
- Raised Rowan one pixel and the Lantern Frog two pixels in all four 04a scenes. Compared them with 04b. Used P03’s roster origin (34, 14) in the Windmill Hills bridge view and compared it with Goldfield.
- Rechecked all 315 native references. All 284 compact cards and 17 larger detail frames in 201 screens preserved the full 64×64 opening. The 94 full and four partial corrections affected 78 screens. All changed pixels stayed within the old and new portrait bounds. Fourteen supplemental placements passed.
- Compared all 72 character and 29 creature crops in three palettes and both facings. The 606 renderings preserved every opaque source pixel. The Snow Owl and Tidehouse Snail retain their approved lower compositions.
- Checked the offline service and progression views, including solo Rest, Rest with three characters and all 24 progression examples. Twenty Chromium screenshots matched the corresponding canvases at integer scales on two desktop and two emulated landscape phone sizes. Physical devices and the playable rebuild remain untested.

### Portrait Placement Review

**Initial findings before [08i](#batch-08i-v1).** Across 315 native screen references, 201 contained 301 visible framed portraits. Fourteen additional placements on three comparison sheets passed. Counts include repeated reference states. Verified the 72 character and 29 creature crops against their native stances. No approved artwork has been altered.

- **Services and progression.** In 69 screens, 85 portraits overlap the brass. Rest, Market, Fusion, Personal Flaws and the 08h portrait headers put a 64×64 crop four pixels inside a 72×72 rim with eight-pixel sides. Its clear opening is only 56×56. Rest also starts three pixels farther right than the other service headers. Every current character and creature has opaque pixels in the affected area.
- **Combat.** All four 04a v11 scene cards place Rowan one pixel low and the Lantern Frog two pixels low. The later 04b and 05 cards have the correct inset. The remaining 208 native placements clear the frame, including Party, saves, travel, Begin Journey, detail sheets and transfers.
- **Crop consistency.** The 07a bridge study uses the pilot P03 origin (32, 14). The 04d roster, Continue, Manage Saves and Goldfield use (34, 14). Both frames are centered. The crop shifts the subject by two pixels.
- **Agreed standard.** Retain 64×64 crops. Use the Party frame geometry for compact cards with a four-pixel border and keep the 80×80 rim with an eight-pixel border for details. Reuse the roster crop per model and confirm the placement with the designer before integration.

### Batch 08h v1

**Approved.** The [retained references](visual/approved/progression-08h-v1/SHA256SUMS) preserve all 24 numbered screens and four 2× views from the [review package](visual/batch-08h-v1.sha256). Keep the review controls outside gameplay. See the [portrait review](#portrait-placement-review) before using the headers.

1. **Source.** Matched all twelve art inputs. The study uses [Ledger Holder v2](#ledger-holder-v2), original creature colors, [08g daylight](#batch-08g-v1), Riverside Plaza and the 08e interface. Keep Clock Owl’s built-in lift. The two form comparisons use Courier and Postmaster, then Gryphon and Ibis Gryphon. Where only a palette change exists, show a name choice alone in the study.
2. **Decisions.** Twelve examples replay Journey commands. Training and Skill Improvement use the returning town’s Rest interior. Only a successful dungeon clear opens Training. Verify shared Universal marks, optional Tags, removal, retained BP and the Skill Total or Magnitude. The post-victory offer can be a Skill, an Independent with its Skill and Flaw, or a Tag. Declining preserves Wealth. Checked 4,304 layouts, 364 valid Upgrade previews and 208 blocked combinations across the sample states.
3. **Exports.** The 24 frames matched in 96 offline Chromium comparisons across 1366×768 and 1920×1200 desktop windows and emulated 640×360 at DPR 2 and 844×390 at DPR 3. Checked touch, keyboard, mouse and the landscape gate. Reopened the exported examples and verified all 44 PNGs and the package hashes. Physical devices and live integration remain untested.

### Shared Character Roster

**Approved for both player selection and NPC roles.** The [roster](visual/README.md#shared-character-roster) includes the initial 64 designs, all six approved service characters from 08d–08f, the man carrying brass scales and Ledger Holder v2. The pictured occupations and locations are examples. Use [08g lighting](#batch-08g-v1) and the Journey’s seeded cast.

1. **Source.** Matched the two remaining 128×128 cells to the [08d v5 study atlas](visual/batch-08d-v5.sha256). Checked 1×, 3× and enlarged face comparisons against the official characters. Cell 4 is 102 pixels tall with 4,023 opaque pixels and the common foot anchor. Preserve its original stance and the 64×64 crop starting at (32, 17).
2. **Approved in v2.** Use the [Ledger Holder](#ledger-holder-v2) for cell 8. Exclude the first import and mixed study sheet.
3. **Files.** The [approved subset](visual/approved/shared-08-v1/SHA256SUMS) adds only cell 4 and its direct headshot alongside an index of the seven designs. Preserve the earlier six from their approved revisions. All seven headshots match their stances pixel for pixel.
4. **Staging.** Before adding P72, across all 4,970 distinct player and NPC pairs the closest horizontal gap is 46 native pixels. Isolated Bellwater views show P71 as the herbalist with Rowan at seed 18 and as the player with P69 at seed 3. Both use the approved example panel values. The 960×540 and 1920×1080 desktop captures and emulated 640×360 at 2× and 844×390 at 3× matched the native scene at integer scales. Physical phones and live gameplay remain untested.
5. **Expanded roster.** All 5,112 distinct player and NPC pairs retain at least 46 pixels of horizontal clearance. In 9,216 seeded town casts, P72 appeared as an NPC 852 times. No cast reused the player or duplicated a resident.

### Ledger Holder v2

**Approved as P72.** The [retained files](visual/approved/ledger-08-v2/SHA256SUMS) include the corrected stance, its 64×64 headshot and frame data. Both PNGs match the [review package](visual/ledger-08-v2.sha256). Available for player selection and NPC roles.

1. **Expression.** Reconstructed cell 8 from the [08d v5 source sheet](visual/batch-08d-v5.sha256) with the Direct Sheet D tools. Samples at (67, 44), (69, 44) and (68, 45) restore the raised corner and short line. A fourth sample at (70, 45) connected the mouth to the jaw and was discarded. Checked the original, first import and revision alongside the eight reference characters.
2. **Placement.** Staged the character as merchant and player in the approved 08g Mill Town Market. The control matched the approved frame exactly. Eight offline Chromium checks matched native placement and integer scaling on two desktop sizes and two emulated landscape phone sizes. Live gameplay and physical devices remain untested.
3. **Exports.** Reopened the package and reproduced both PNGs byte for byte. The 128×128 stance retains the same 3,760 opaque pixels, 103-pixel height and (64, 126) anchor. All 16,381 pixels outside the three samples are unchanged. The 64×64 portrait matches the window starting at (30, 17).

### Batch 08g v1

**All eight lighting corrections approved.** Use the [08g v1 daylight backgrounds](visual/README.md#approved-town-daylight) for Rest, Market, Fusion and Personal Flaws in both towns. Party uses each corrected Rest scene. The [20 retained files](visual/approved/daylight-08g-v1/SHA256SUMS) match the [review package](visual/batch-08g-v1.sha256) and include eight native backgrounds, ten context frames and two measurement records. The corrected lighting supersedes older interiors shown in 08c–08f. The source studies, comparison controls and sample data stay outside the game.

**Future work.** Follow [Location Lighting and Palettes](visual/README.md#location-lighting-and-palettes). Compare each new asset directly with the original approved local reference. Maintain continuity within a location and let other locations use their own palettes.

1. Used each exterior directly as the daylight reference. Applied the new lighting studies to the existing pixel grids, preserving props, actor placement, headshots and UI. Mean HSV saturation moved from 53.0–62.4% to 38.7–40.4% in Bellwater and from 52.2–70.6% to 40.6–43.1% in Mill Town. The town references measure 41.9% and 44.4%. Compare the same stone, timber and floor samples alongside the whole-room figures.
2. Sheet 01 compares towns with services. Sheets 02–03 show the original and correction for every room, 04 shows material details at 2× and 05 checks the Party crops. Reopened 18 boards and checked the image cells. All 295,805 high-contrast pixel boundaries tested retained their light and dark sides.
3. All 117 offline Chromium comparisons passed on desktop and four emulated landscape phones. Physical devices and Safari remain untested. The viewer switches among static frames. It leaves saves and the playable build untouched.

### Batch 08f v1

**Approved.** The [43 retained files](visual/approved/flaws-08f-v1/SHA256SUMS) match the [08f review package](visual/batch-08f-v1.sha256). They include both herbalists, their direct headshots, [sprite measurements](visual/approved/flaws-08f-v1/source/herbalists.json) and 19 personal Flaw screens per town. Use the frames for the [interface and decisions](visual/README.md#personal-flaws). Use [08g v1](#batch-08g-v1) for both apothecary backgrounds. Amberfield is Mill Town in the main example. Only personal Flaws are eligible.

1. Compare the two 128×128 sprites in the last column of `Herbalists.png` at 1× and 2×. Inspect the exact 64×64 crops and the four recovered mouth samples in Mill Town. Compare both rooms to the four approved fields, inns and workshops. Door, pull, sill and bench heights are approximately 118, 64, 64 and 58 px in Bellwater and 120, 65, 77 and 54 px in Mill Town. Sills use estimated local floor lines. See `proofs/Scale.png`.
2. Sheets 01–07 show affected Skills, Tags, reductions, full removal, Relief Rewards, confirmations, shortfalls, paging and the empty list. Seven in-memory examples use the Journey engine. Four use test balances. No recovery, travel or save changes occur in the viewer.
3. Verified the foreground and cast in all 38 frames. Checked 254 layouts, 36 enabled choices and 30 disabled choices. All 104 Chromium comparisons passed on desktop and four emulated phones. The browser blocked direct file navigation, so tests loaded the complete HTML into an offline document. Physical devices and arbitrary late-game parties remain untested.
4. At approval, verified both headshots against their source pixels and the mirrored herbalists against all 38 frames. Both herbalists and the Flaw list panels match the 08g daylight frames pixel for pixel.

### Batch 08e v7

**Approved in full.** Preserve the [two artisan sprites and headshot crops](visual/approved/fusion-08e-v7/artisans.json), both portraits, 40 ordinary and Independent Skill Fusion screens and six detail views from the [review package](visual/batch-08e-v7.sha256). Check [all 51 file hashes](visual/approved/fusion-08e-v7/SHA256SUMS). Use [Curtains](#batch-08e-v4) in Bellwater and [Green Oak](#batch-08e-v6) in Mill Town. Ambervale is the example Journey’s name for Mill Town. The preview controls and sample parties stay outside gameplay.

1. Compare the last column of `Artisans.png` to the original eight at 1× and 2×. The approved v7 sprites and 64×64 headshots match the v1 proposals. Both opening screens match the approved references pixel for pixel. The preview also uses the approved Market and Rest backgrounds.
2. Select a Skill in the pairing comparison to inspect its Tags before choosing. Review lost Improvement marks, Flaws, equipment Uses and cost, then confirm or cancel. Sheets 01–06 show the decisions. The offline viewer uses four Journey examples and the existing party commands in memory.
3. Checked 3,604 layouts, 84 affordable plans and two blocked by cost. Verified the cast and room foregrounds in 40 frames and six details. All 144 Chromium screenshot comparisons passed on desktop and four emulated landscape phones. Physical phones and arbitrary late-game inventories remain untested.

### Batch 08e v6

**Green Oak approved for Mill Town.** Use [08g v1](#batch-08g-v1) for lighting. The [original room](visual/approved/mill-fusion-08e-v6/Mill-Fusion.png) and [reference frame](visual/approved/mill-fusion-08e-v6/01-Green-Oak.png) document the composition. Verify [both hashes](visual/approved/mill-fusion-08e-v6/SHA256SUMS). This [requested color study](visual/batch-08e-v6.sha256) keeps v5 Study 01’s composition and lower workbench. Only the wooden press frame and base plate take the green finish. The 960×540 mock-up differs in 2,617 pixels within the press. Compare the original and revised press at 2× in sheet 02 and inspect the detail at 4× in sheet 03. The artisan and panel were approved in [v7](#batch-08e-v7).

### Batch 08e v5

**Superseded by [Green Oak](#batch-08e-v6).** The [review package](visual/batch-08e-v5.sha256) proposed Mill Town Study 02, Millwright (`source/art/Mill-Fusion.png`). Only the room is under review. The static panel retains the example name Ambervale.

1. Compare Oak, Millwright and Sheaf in sheet 06 and the full frames in `studies/`. Each room uses one grid across the entire painting. Millwright’s green press, wheat and brass gear distinguish the workshop from the Market. The other benches sit below the 52–60 px range.
2. Compare sheets 03, 05 and 07. Study 02 measures about 121 px at the door opening, 65 px to the ring, 79 px to the raised sill and 53 px to the workbench. The sill matches the inn and Market. The press is larger than Bellwater’s. Check the eight standing sprites in sheet 04.
3. Verified all three frames against the reconstructed rooms, sprites and unchanged panel. Verified the proposed room at 1× and 2×. All 25 offline Chromium comparisons matched on desktop and four emulated phone sizes. Physical devices and live Fusion decisions remain untested.

### Batch 08e v4

**Study 02, Curtains, approved for Bellwater.** Use [08g v1](#batch-08g-v1) for lighting. The [original room](visual/approved/bellwater-fusion-08e-v4-02/Bellwater-Fusion.png) and [reference frame](visual/approved/bellwater-fusion-08e-v4-02/02-Curtains.png) document the composition. Verify [both hashes](visual/approved/bellwater-fusion-08e-v4-02/SHA256SUMS). Reconstructing the original drawing and staging the v1 cast reproduced the approved `studies/02-Curtains.png` byte for byte. The right pennant runs off the frame as reviewed. The artisan, portrait and Fusion panel were approved in [v7](#batch-08e-v7).

The following checks describe Study 03, the superseded default in the [original package](visual/batch-08e-v4.sha256).

1. Compare three complete room drawings in sheet 06. The third has the smaller press and a visible right corner post. The reconstruction uses one grid across the 680×540 painting. No furniture was placed separately.
2. Compare the workshop to the local inn and Market in sheets 01 and 05. The door opening measures about 116 px, the ring 64 px, the scenic sill 58 px and the workbench 53 px. Compare all eight player stances in sheet 04.
3. Verified both integer scales, sprite pixels, the 64×64 headshot and the unchanged panel. All 25 offline Chromium comparisons matched on desktop and four emulated phone sizes. Physical devices and live Fusion decisions were outside this room study.

### Batch 08d v15

**Composition approved.** Use [08g v1](#batch-08g-v1) for lighting. See the [original room](visual/approved/mill-market-08d-v15/Mill-Market.png) and [reference frame](visual/approved/mill-market-08d-v15/03-Mill-Market.png) from the [review package](visual/batch-08d-v15.sha256). Verify [both hashes](visual/approved/mill-market-08d-v15/SHA256SUMS). This replaces only the Mill Town Market background. Keep the v5 merchant, portrait and trade panels.

1. Sheet 03 compares the shop with v12. Only the old counter area changes. Check the planks, baseboard and corner post in the 2× detail.
2. Check the eight player silhouettes in sheet 04 and the full Market frame. The actors, shelves and green trading panel match v12. The shopkeeper and the stocked wall identify the Market.
3. Verified the native export against the source hash and the 2× proofs against native pixels. All 20 offline Chromium comparisons matched on desktop and four emulated phone sizes. Physical devices remain untested.

### Batch 08d v14

**Both angles rejected.** See [v15](#batch-08d-v15) for the room without the counter. The [review package](visual/batch-08d-v14.sha256) returns to the v12 counter. Both versions move the center of its front edge 32 px toward the foreground so either angle clears the corner post. Keep the v5 Mill Town reference until approval.

1. Sheet 03 compares v12 with A, following the floorboards, and B, following the right wall. Each change is one native pixel vertically per seven across. Both use the same midpoint and 62 px height.
2. Compare the native rooms and 2× crops in sheets 01 and 02. Check the two 960×540 frames, the eight stances and the shelf and post behind the counter. All differences from v12 are confined to the counter and surrounding area.
3. All 30 offline Chromium comparisons matched on desktop and four emulated phone sizes. Physical devices remain untested.

### Batch 08d v13

**Rejected.** The [v13 counter](visual/batch-08d-v13.sha256) changed the short end and proportions while leaving the long edge horizontal. See [08d v14](#batch-08d-v14) for the angle comparison.

1. Compare the v12 and v13 counters in sheet 07 at 2×. The new left end recedes toward the doorway. Two feet, their shadows and visible floor behind the tabletop establish depth. The near leg measures about 67 px from the lip to the floor.
2. Check the full frame and all eight stances. The v12 grid is fixed. All 28,488 changed pixels lie within the desk, its contents, shadows and the small area uncovered behind it. The remainder of the frame is identical.
3. All 20 offline Chromium comparisons matched the exports across desktop and four emulated phone sizes. Physical devices remain untested.

### Batch 08d v12

**Superseded by [08d v13](#batch-08d-v13).** The counter in the [v12 room](visual/batch-08d-v12.sha256) looked awkward.

1. Reconstruct the full 680×540 shop on one grid. Preserve the inn’s camera, shutters, roof supports and light. The shelves fit between the timber posts. The shorter counter and smaller ledger leave the foreground open.
2. Sheets 01–06 show the local inn, counter, floor lines, eight players, both Markets and the back wall. Approximate heights from the local floor are 121 px for the opening, 65 px for the ring, 79 px for the raised sill and 62 px for the counter. Both actors keep their approved positions. Ambervale is the example town name on the existing panel.
3. The native and doubled proofs preserve the sprite pixels. All 20 offline Chromium comparisons matched the PNGs on desktop and four emulated phone sizes. Physical devices remain untested.

### Batch 08d v11

**Composition approved.** Use [08g v1](#batch-08g-v1) for lighting. See the [original room](visual/approved/bellwater-market-08d-v11/Bellwater-Market.png) and [reference frame](visual/approved/bellwater-market-08d-v11/03-Bellwater-Market.png) from the [review package](visual/batch-08d-v11.sha256). Verify [both hashes](visual/approved/bellwater-market-08d-v11/SHA256SUMS). The room replaces the v5 Bellwater background only. Keep the approved shopkeeper, portrait and trade screens.

1. Sheet 05 compares the back right corner at 2×. Restore the timber from the roof beam behind both shelves and the rope to the crate. Only 2,568 native pixels changed, all within the repair area.
2. Compare with the inn and all eight stances. The counter, floor, characters and trade panel retain their v10 pixels.
3. All 20 offline Chromium comparisons matched the exports on desktop and four emulated phone sizes. Physical devices remain untested.

### Batch 08d v10

**Superseded by [08d v11](#batch-08d-v11).** The [v10 room](visual/batch-08d-v10.sha256) was missing the corner post behind the right shelves.

1. Keep the open floor. Group the books and pottery, add folded stock and a parcel, and size the hanging goods between v8 and v9. Sheet 05 compares all three revisions at 2×. The first pass in `process` is excluded.
2. Compare with Rest and the eight player stances on sheets 01–04. The room keeps the same camera and foot anchors. The new painting has slightly warmer wood.
3. All 20 comparisons matched the exported pixels in offline Chromium on desktop and four emulated phone sizes. Physical devices remain untested.

### Batch 08d v9

**Superseded by [08d v10](#batch-08d-v10).** The designer found the goods too small and the shelves too empty in the [v9 review](visual/batch-08d-v9.sha256).

1. The revised painting continues the planks across the former rug and reduces the goods on the back walls. Sheet 05 compares the shelves at 2×.
2. Sheets 01–04 check the room against Rest, the counter and both floor anchors, and the eight official stances. The counter cloth stays.
3. The 20 offline Chromium comparisons matched the exported frames on desktop and four emulated phones. Physical devices remain untested.

### Batch 08d v8

**Superseded by [08d v9](#batch-08d-v9).** The [v8 review package](visual/batch-08d-v8.sha256) records the earlier version with the runner and larger merchandise.

1. Build the complete shop around the inn’s camera and local materials. The small river window leaves room for travel goods. The runner and sales counter extend into the foreground with a clear aisle for the shopkeeper. Reconstruct one grid over the whole room. Keep the working drawings in `process` out of production.
2. Compare sheets 01–04 at 1× and 2×. Approximate sizes are 115 px for the doorway, 62 px for the ring height, 57 px for the sill and 62 px for the counter. Compare the counter flask to the slightly smaller one in hand. Check all eight stances beside the approved keeper.
3. `Review.html` switches between Town, Rest and Market. Market also has an empty room view. All 20 checks matched the PNGs in offline Chromium on desktop and four emulated phones. Physical devices remain untested.

### Town Interiors 08d v7 and 08e v3

**Approval withheld.** The furnishings sat too far from the cast and the merchandise varied in scale. See [08d v8](#batch-08d-v8) for the first replacement study. The [review package](visual/batch-08d-v7-08e-v3.sha256) contains four new drawings at the agreed [scale](visual/README.md#interior-scale). Begin with `04-Rooms.png`. Compare the two towns with their unchanged entrance and inn on sheets 01 and 02. The room switch in `Review.html` shows each proposal with or without the cast. Keep the v1 artisan and Fusion interface decisions separate.

1. Each room began as a new scale sketch with the local Rest room and official eight as style references. The second drawing pass introduced side walls, more depth at the counters and light across the floor. Reconstruct each complete painting on its own native grid. Check the arch courses, pulls and shutters at 2×.
2. `03-Scale.png` shows openings of 118–121 px. Bellwater’s sills measure 58 and 57 px. Mill Town’s measure approximately 77 and 79 px. The basket obscures the Market floor line. Counters are 63 and 64 px high, benches 57 and 56 px.
3. The eight reference sprites, fixed player and NPC placements, 280×540 panels, 1× board crops and 2× exports were checked separately. All 60 viewer captures matched the PNGs in offline Chromium across one desktop and four emulated phone sizes.

### Town Scale 08d v6 and 08e v2

**Scale accepted. Drawings superseded.** The designer requested a fresh start for all four rooms. See [08d v7 and 08e v3](#town-interiors-08d-v7-and-08e-v3). Use [interior scale](visual/README.md#interior-scale) for future rooms. The [joint review manifest](visual/batch-08d-v6-08e-v2.sha256) identifies the four proposals and comparison files. Keep the approved 08d v5 rooms on record and review the 08e v1 artisans, portraits and Fusion decisions separately.

1. Compare each town’s original entrance and Rest frame with Market and Fusion at 1×. The 128×128 sprites, positions, local 280×540 panels and reference frames are unchanged. Use `Review.html` to switch the four room drawings between prior and revised at full frame size.
2. Check `03-Scale.png` against the 101 px player. Bellwater openings measure 114, 123 and 120 px in Rest, Market and Fusion. Mill Town measures 122, 122 and 116 px. Sills measure 53, 54 and 55 px in Bellwater and 79, approximately 76 and 76 px in Mill Town. The side table hides the Mill Town Market floor line.
3. Check front edges at their own depth. Bellwater and Mill Town counters measure 64 and 68 px. The two benches measure 59 and 53 px. Verify the revised sill and lowered side table together. The offline viewer passed 60 pixel comparisons across five landscape viewports in Chromium, including emulated touch. This review covers the scenery and its framing.

### Batch 08e v1

**Historical study.** Review the [artisans and Fusion screens in v7](#batch-08e-v7). See [Bellwater](#batch-08e-v4) and [Mill Town](#batch-08e-v6) for room decisions. The original room drawings are superseded. The [study manifest](visual/batch-08e-v1.sha256) covers two workshops, two proposed artisans, portraits, 40 screens, the offline preview and supporting sources. Review the Bellwater bindery and mill press in `Fusion.png`, then use `Review.html` to compare choices. The same party is used in both rooms. The sample Journeys call the mill town Ambervale. Leave personal Flaw services for a separate review.

1. **Linework.** Compare the 08d v5 Markets on the left of `Market-and-Fusion.png` with the workshops on the right. Reconstruct each complete room at 680×540 and apply the v5 contour method to selected thick strokes. The sampled doorways in `proofs/Details-3x.png` now have a one-pixel median horizontal dark run. The press retains deeper shadows.
2. **Staging.** Compare the proposed artisans from cells 5 and 6 of the 08d study against the original eight in `Artisans.png`. Restore four mouth pixels from the Bellwater artisan’s source cell. Verify both 64×64 headshots against their 128×128 sprites. Check the player at (211, 489) and the artisan at (346, 492) in all 40 frames.
3. **Decisions.** Use the existing Fusion quote and party commands in four examples. Check 84 affordable plans and two blocked by cost, with 3,604 layout checks. Compare the paired and unpaired costs, Flaws, lost marks, remaining Uses and separate Upgrades. Cancel occupies Continue’s position on confirmation. Offline Chromium passed 129 frame comparisons on desktop and four emulated landscape phones. The other rooms are comparison views. The preview reads and writes no player saves.

### Batch 08d v5

**Approved with subsequent lighting updates.** Use [08g v1](#batch-08g-v1) for current backgrounds. See the [37 retained files](visual/approved/interiors-08d-v5/SHA256SUMS) for both inns, both Markets, the corrected shopkeepers, portraits and trade flow. The inns supersede the 08c v2 art for both Rest and Party. Keep the established Party crop. In the [review package](visual/batch-08d-v5.sha256) only Revised is approved. Exclude the study atlas, other candidates, comparison controls and sample data.

1. **Contours.** Check the paired views in `Linework-2x.png` and `Contours-4x.png`. V4 still had broad bands on the Bellwater doorway, rolled goods and Mill Town walking sticks. Reconstruct the original grid, verify it against v4, then extend the adjoining surfaces over selected stroke edges using samples from the new study. Retain the recessed shadows. The median dark run on the sampled inn door edge fell from two pixels to one, matching Bell Steps. This is a local measurement.
2. **Materials and staging.** The final pass protected the brass rings and other small details and avoided isolated notches along straight edges. Over 98% of each room remains unchanged. Check `Town-Rest-Market.png` for the player against the rooms and approved entrances at native size. The 16 full views kept the same stance and anchor. Party retains the condensed inn crop.
3. **Comparison and exports.** All six Previous views reproduce the corresponding v4 frames exactly. Offline Chromium checked the comparisons and 24 Market frames on desktop and four emulated landscape phones. Checked 7,200 layouts across 142 example states and all 119 PNG files. Physical devices and Safari remain untested. No integration or deployment.

### Batch 08d v4

**Superseded by [v5](#batch-08d-v5).** In the [review package](visual/batch-08d-v4.sha256), Previous shows v3 and Revised shows v4. Press V or use the artwork selector in `Review.html`. The two 08c v2 inns retain their approval.

1. **Linework.** Compare `Linework-2x.png`, `proofs/Archways-2x.png` and `proofs/Planks-2x.png`. The new study supplied outline colors only. The final pass kept the v3 drawing, restored narrow shadows inside the arches and softened the long seams between boards. Both Markets changed more than either inn.
2. **Staging.** All six Previous views matched v3 byte for byte. Across 16 full Town screens the player stayed at (211, 489). Checked the eight reference stances in each room and the condensed Party views against the same inn crops.
3. **Verification.** Offline Chromium checks covered the comparisons and 24 Market frames on desktop and four emulated landscape phones. Checked 7,200 menu layouts across 142 example states and verified the rebuilt package against its manifest. Physical devices and Safari remain untested. The game and deployment are unchanged.

### Batch 08d v3

**Superseded by [v4](#batch-08d-v4).** The [review package](visual/batch-08d-v3.sha256) proposes four interiors. The 08c v2 inns retain their approval. Both town entrances, the corrected v2 shopkeepers and the trade examples carry over. In `Review.html`, switch between Previous and Revised with V or the artwork selector. The two before-and-after sheets show the previous rooms on the left and proposed rooms on the right.

1. **Materials.** Compare each 680×540 interior with its entrance in `Town-Rest-Market.png` and the arches and beams in the 2× proofs. Keep the broader highlights, chipped edges and broken plank seams. The third lighting pass on the Markets kept the shapes of the first pass with quieter highlights near the figures.
2. **Placement.** Check `Rooms.png` and the eight reference stances in each room. The full-view player matched pixel for pixel across eight screens per town at (211, 489). Party uses the revised inn under the same condensed layout. All ten approved inn frames matched in Previous.
3. **Interaction and exports.** Offline Chromium checked 24 Market frames plus both versions of Rest, Market and Party in each town on desktop and four emulated landscape phones. Shortened the spacing around the preview controls to prevent clipping at 568 and 667 pixels. Checked 7,200 trade and menu layouts across 142 example states. Physical devices and Safari remain untested. No changes to the game or its deployment.

### Batch 08d v2

**Superseded by [v3](#batch-08d-v3).** The [package manifest](visual/batch-08d-v2.sha256) covers both Markets, shopkeepers, portraits, trades and comparison sheets. In `proofs/Bellwater-Face-4x.png` the corrected portrait is on the right. Four pixels sampled from the original drawing restore the mouth. Use the proposed sprite and its direct 64×64 crop from `source/art` for review. The study atlas is the uncorrected input.

In `Town-Rest-Market.png`, compare each entrance with Rest and Market at native size. Bellwater is above Mill Town. The thinner trim, small highlights and smoother shadows in the rooms are most visible in `proofs/Doors-2x.png` and `proofs/Town-Details-2x.png`. All six 680×540 backgrounds were reproduced pixel for pixel with the same conversion code. The approved entrance and inn files remain unchanged.

All eight full views in each town share the right-facing player anchor (211, 489). Chromium checks matched the player pixels in all 16 views, all ten approved inn frames including condensed Party, and 24 Market frames on desktop and three emulated phone layouts. Physical devices and Safari remain untested. The mock-up stays outside the game.

### Batch 08d v1

**Superseded by [v2](#batch-08d-v2).** The [package manifest](visual/batch-08d-v1.sha256) covers the standalone preview and reference material. Proposed items are the Bellwater and Mill Town Markets, the first two shopkeepers and portraits, and the trade interface. The six remaining Direct Sheet D source cells are unassigned. The previously reserved Market Lane stays unassigned.

1. Compare both interiors with `Markets.png`, then use Figures in `Review.html` to check the two complete 680×540 scenes. Confirm the floor space and scale against the eight reference stances.
2. Review the final column of `Keepers.png` and the enlarged `proofs/Keepers-3x.png`. The 102 and 101 pixel figures have their original (64, 126) anchors. The portraits are direct 64×64 crops.
3. Review Buy and Sell, Skill and Tag information, ownership, available Uses, the Wealth change and cancellation. In Bellwater, compare First Visit and Returning Party. A fresh Rainfall Tonic resells for 13 Wealth and a four-use one for 10. The two towns have separate demo inventories.

Seed 133 produced 142 reachable sample states across four examples per town. Journey commands checked 27 purchases, 174 sales, 306 transfers and 399 blocked purchases. Layout checks covered 7,200 renders. Chromium matched 24 native frames on desktop and three emulated phone layouts. All ten approved inn frames matched. Physical devices and Safari remain untested. Fusion, Flaw services and progression choices are separate reviews.

### Batch 08c v2

**Layout approved.** The [08c v2 frames](visual/approved/inns-08c-v2/SHA256SUMS) document the original layout. [08d v5](#batch-08d-v5) supersedes the backgrounds. Party uses the local inn in town, the regional battlefield on the overworld and the dungeon battlefield in a dungeon. In the [study package](visual/batch-08c-v2.sha256), Party uses the same local inn whether opened from town or after Rest. Opening Party does not trigger Rest. Both rooms use the original v1 pixels at 1×, starting at row 264 for Bellwater and 230 for Mill Town. The approved Party layout, palettes and sprite positions remain unchanged. Check the solo and returning views and the floor below each shadow. The Rest screens matched v1 exactly. Offline Chromium passed on desktop and two emulated phone layouts. No change to combat or assignments outside town.

### Batch 08c v1

**Rooms and free Rest approved.** Use [v2](#batch-08c-v2) for Party. The [review package](visual/batch-08c-v1.sha256) keeps the approved Bell Steps and A3 Weathered arrivals. Seed 133 calls Mill Town Ambervale. Both entrances and both returning Party views after Rest match the respective reference captures byte for byte.

1. Compare the two 680×540 rooms in `Rooms.png` and the original eight stances in `proofs`. Check Bellwater’s river window and Mill Town’s timber loft against the scale of the character and furniture.
2. In `Review.html`, choose Rest → Full Rest · Free → Party → Back → Back to Town. Compare the before and after panels in `Rest.png`. Use 1 and 2 to switch towns, including during Rest. Check the solo and returning examples.
3. The outdoor Party views in `Party.png` were superseded by the town interiors in v2. The combat locations remain unchanged. Paid services and NPCs have separate reviews.

The examples use Journey snapshots. Across both towns, 16 pairs of consecutive Rest commands preserved Wealth and Improvement marks. Save round trips and 24 equipment transfers passed. Offline Chromium matched 20 native frames on desktop and three emulated phone layouts, with portrait blocking and 676 checks for menu bounds and overlap. Physical phones and Safari remain untested.

### Batch 08b v3

**A3 Weathered approved for Mill Town.** Preserve [Mill Yard](visual/approved/mill-town-08b-v3/Mill-Yard.png), the [arrival frame](visual/approved/mill-town-08b-v3/03-Weathered.png) and [their hashes](visual/approved/mill-town-08b-v3/SHA256SUMS). The designer compared it with Bell Steps and corrected Market Lane. Keep A2, Broad and other candidates out of the rebuild. The [review package](visual/batch-08b-v3.sha256) includes comparison material. Review the Party backdrop and Rest flow separately.

1. **Detail.** Kept A2’s camera distance. Replaced the foreground pear tree with the continuation of the lane. Redrew the roof tiles, paving, foliage and water in larger shapes. Compared the materials with Bell Steps at native size and checked the same regions across the three mill drawings at 2×. Weathered restores selected edge highlights and worn surfaces.
2. **Placement.** All three scenes keep the 128×128 sprite at (211, 489). Verified the eight reference stances, all 4,399 opaque Rowan pixels, the previous A2 arrival and all 19 side panels.
3. **Export.** Checked six views with and without Rowan, 314 menu states, desktop and three emulated phone sizes in offline Chromium. Verified the extracted package after rebuilding. Physical phones and Safari are untested.

### Batch 08b v2

**Scale retained.** The designer requested removal of the framing tree and larger surface details. See [v3](#batch-08b-v3). The [review package](visual/batch-08b-v2.sha256) opens on A2. Compare Original and Wider Only with Rowan at (245, 514). Switch to A2 to see the same wider composition with Rowan at the Bell Steps position (211, 489). The Party backdrop remains provisional.

1. **Composition.** Set the mill farther back to reveal the uphill street and clear the chimney from the top edge. Checked the wheel, door, approach, character silhouette and the lower margin at 1× and 2×.
2. **Continuity.** Matched the original arrival and all 19 right-hand panels to v1. Verified all eight reference stances in the three views. All 4,399 opaque Rowan pixels match the source.
3. **Export.** Rebuilt the packaged images and viewer and checked hashes. Matched six arrival states at integer scale on desktop and three simulated phone layouts in Chromium. Checked 314 menu states. Physical phones and Safari are untested.

### Batch 08b v1

**A preferred.** See [v2](#batch-08b-v2) for the scale and framing revision. Compare A · Mill Yard, B · Millrace Walk and C · Baker’s Bend in the [review package](visual/batch-08b-v1.sha256). All three use the [approved watermill](visual/approved/locations-07b-v5/sprites/Mill-Town.png). Ambervale is the name generated for seed 133. Windmill Hills H9 is a proposed backdrop for Party inspection here. Existing battlefield assignments remain unchanged.

1. **Art.** Reconstructed three complete views on the 680×540 grid. Removed the jug behind the traveler, reduced the scale of granary and bakery props, and checked the doorways, wheel, terrain and footing at native scale and 2×.
2. **Context.** Checked all eight reference stances in each scene at (245, 514). All 4,399 opaque Rowan pixels match. The six arrival views with and without Rowan share one right-hand panel. Generated the stock and travel examples using the second town. Rest and paid service designs remain separate decisions.
3. **Review build.** Verified native pixels, navigation, landscape gating and 314 menu states in offline Chromium. Compared desktop and three emulated phone profiles. Physical phones and Safari remain untested. The selector and example controls are exclusive to the review.

### Batch 08a v5

**Approved for a future location.** Reserve the [corrected Market Lane](visual/approved/market-lane-08a-v5/Market-Lane.png) and its [scale reference](visual/approved/market-lane-08a-v5/02-L.png). Verify the [approved hashes](visual/approved/market-lane-08a-v5/SHA256SUMS). Leave its location unassigned. Bellwater uses Bell Steps. Earlier versions are excluded. See the [review package](visual/batch-08a-v5.sha256) for the lighting comparison.

1. **Lighting.** Compared native and 2× views. Used a relit study and original A to correct the warmer cast on the existing pixel grid. Checked eight sample areas on the facade, steps, street and sky.
2. **Layout.** Verified both Rowan positions, all eight reference stances, the unchanged comparison frames and all 22 panels. Checked 314 menu states.
3. **Export.** Offline Chromium matched the desktop and three emulated phone views. Rebuilt the packaged scene and comparisons and verified the file hashes. Physical phones and Safari remain untested.

### Batch 08a v4

**Lighting superseded.** The designer liked the [revised proportions](visual/batch-08a-v4.sha256) and requested a correction to the warmer light before approval. Review [v5](#batch-08a-v5).

1. **Scale.** Redrew the stall with smaller produce, balance, barrels, baskets and planter. The counter sits lower and exposes more paving. The curved lane, inn and tower remain in place. Inspected the 680×540 scene, exact 2× crops and all eight reference stances.
2. **Context.** Verified Rowan at the arrival and at the stall. The 21 panels match the retained 15 service states. Original A and approved C match the v3 frames by hash. Checked 314 states for bounds and overlap.
3. **Export.** Offline Chromium matched all three views with and without Rowan and the two stall views on desktop and three emulated landscape phones. Rebuilt the revision and comparisons from the extracted package. Verified all 77 hashes and decoded 57 PNGs. Physical phones and Safari remain untested.

### Batch 08a v3

**C · Bell Steps approved.** Preserve the [680×540 background](visual/approved/bellwater-08a-v3/Bell-Steps.png) and [960×540 arrival frame](visual/approved/bellwater-08a-v3/03-C.png) by their [approved hashes](visual/approved/bellwater-08a-v3/SHA256SUMS). The designer flagged scale issues in the other two [v3 studies](visual/batch-08a-v3.sha256). A and B remain unapproved. See [v4](#batch-08a-v4) for revised Market Lane. Party uses Riverside Plaza.

1. **Source.** Drew three new whole scenes from the official eight and the Bellwater map sprite. Reconstructed each on one 680×540 grid with 367,200 source samples. Inspected at 1× and 2× and checked each reference stance on all three streets.
2. **Context.** Rowan stands on the near cobbles at (211, 489) in all views. Verified all 4,399 opaque sprite pixels, all 15 previous panel states across 19 frames and the approved 04e Party frame. Checked 314 menu states for clipping and overlapping controls.
3. **Export.** Matched the three arrivals with and without Rowan in offline Chromium on desktop and two emulated landscape phones. Checked mouse, touch, keyboard and portrait blocking. Rebuilt the scene files, preview and comparisons from the extracted archive, decoded all 50 PNGs and verified all 69 hashes. No retired file matches. Physical devices and Safari remain untested.

### Batch 08a F1

**Rejected.** The designer dropped Bellwater Waterfront because it was too similar to Riverside Plaza. Retire the v2 scenery and the [F1 comparison](visual/batch-08a-f1.sha256) as art references. No further revisions. Riverside Plaza C4 remains assigned to Bellwater.

1. **Artwork.** Verified the source PNG and all 50 approved 06c v6 inputs. Reproduced all 56 reference views by hash. Compared native Zone III strips and exact 2× detail. Waterfront has coherent scale but the bright far bank reduces back-row contrast.
2. **Footing.** The duel and pair stand on pavement. In all five Zones the Courier’s y=200 anchor is over water. The six-figure Scarab stands on the wall at y=244 and the eight-figure second row reaches the waterline at y=231. Flowers intrude at the front of Zone V.
3. **Checks.** The 2,480 layouts and 62 target list selections passed the renderer checks. These checks do not establish ground contact. Offline Chromium matched 44 views across desktop and two emulated landscape phones. Verified 131 hashes, decoded 109 PNGs from the extracted archive and found no retired file matches. Physical devices and integrated gameplay remain untested.

### Batch 08a v2

**Retired.** The [v2 study](visual/batch-08a-v2.sha256) read as a battlefield. The designer subsequently dropped the [battlefield candidate](#batch-08a-f1). Use [v3](#batch-08a-v3) for town review.

1. **Art.** Reconstructed one new scene with the Quince Orchard workflow. All 367,200 pixels fill the 680×540 field directly. Inspected the bell tower, canal and quay at 1× and 2×. Bellwater shows more rooftops and has brighter seams between stones. Checked the eight reference sprites at one anchor and together on the quay.
2. **Layout.** Verified the full scene against the native PNG, the two comparison views against their sources, all 4,399 opaque pixels of Rowan at the same position in both scenes and the right-hand panels of all 15 v1 screens. The rested Party frame matches 04e. Checked 314 states for control clipping and overlap.
3. **Export.** Matched visible pixels in offline Chromium on desktop and two emulated landscape phones. Checked keyboard, mouse, touch and portrait blocking. Rebuilt the art, HTML and comparison proofs from the extracted package and verified all 65 hashes. No retired file matches. Physical phones and Safari remain untested.

### Batch 08a v1

**Artwork superseded.** The designer liked the menu and flagged the scale of the town relative to the battlefield. See [v3](#batch-08a-v3) for scenery review. The [package manifest](visual/batch-08a-v1.sha256) identifies the source, 15 captures, proofs and offline preview. Market stock, ordinary Fusion quotes, the personal Flaws view, Journey summary and exit boundary demonstrate navigation. Paid actions, interiors and progression screens require separate review.

1. **Native art.** Reconstructed the 480×270 scene using 129,600 source samples. Checked the bridge and bell at native and enlarged scales. The menu uses columns 24–363 at 2×. The gate, boat and lanterns stay clear of the panel. Checked all eight reference stances on the bridge. Rowan retains all 4,399 opaque pixels.
2. **State and layout.** Replayed Journey seed 133. The returning party retained 60 Wealth and three marked Skills through Rest. The resulting Party view matched 04e v1 byte for byte. Checked 314 states for control overlap and clipping.
3. **Export.** Verified the visible scene and menu pixels in offline Chromium on desktop and two emulated landscape phones. Checked keyboard, mouse, touch and portrait blocking. Rebuilt the illustration and HTML from the extracted package, verified all 51 hashes and found no retired file matches. Physical devices remain untested.

### Batch 07c v4

**Four-way movement approved.** Use the [four-way pad and map view](visual/approved/travel-07c-v4/01-Four-Way.png) from the [approved subset](visual/approved/travel-07c-v4/SHA256SUMS). This replaces the v2 movement controls and collision model. Keep the scenery and optional stories. Omit all landmark tracking. The [complete comparison](visual/batch-07c-v4.sha256) is review history only. Exclude eight-way movement, mode switching, route replays, grid overlays and example selectors from the game.

- Walk north, east, south or west on an 8×8 native-pixel grid at 360 native pixels per second. Use the latest held direction for simultaneous inputs. Tapped paths follow the same cardinal steps. Stop at a blocked edge.
- Center the 25×13 footprint on the feet. Check the entire movement segment against trunks, foundations, arch piers, Enemy bases and shorelines. Keep bridge decks and the opening through Glassmakers’ Arch walkable. Release the Enemy footprint on victory. Preserve depth ordering and opaque foliage.
- Keep the 64×64 terrain and 128×128 sprite sizes. Apply this decision to the overworld. Dungeon movement remains separate.

1. Reviewed all 30 sample starts on seeds 14 and 13. Kept tree canopies opaque and moved obscured starting points. Checked the pad and map at native and enlarged scales.
2. Used a 25×13 footprint on an 8×8 grid with swept steps, trunk and foundation collisions, open passage through the arch, and no diagonal corner cutting. Both modes reach the same points. At 360 px/s, eight-way travel shortened aggregate distance by 15.3% across 264 directed trips between the twelve stops. Repeated routing after the central encounter cleared.
3. Checked the offline HTML in Chromium on desktop and two emulated landscape phones. Verified 336 panel states and sampled movement at 30, 60, 90 and 120 Hz. Physical phones remain untested. The game and the Pages playtest are unchanged.

### Batch 07c v3

**Retired during 09d.** The [historical preview](visual/batch-07c-v3.sha256) tracked first approaches. Retain the landmark designs and optional stories only.

1. Reused the approved travel artwork and the existing Visit Recorded panel. Excluded the manual button.
2. Checked all four landmarks, arrival by route, optional reading and revisiting on seeds 14 and 13. Tested combined strides and restoration separately in the engine.
3. Verified the offline preview and native frames on desktop and two emulated phones. Physical phone testing remains for the playable rebuild.

### Batch 07c v2

**Approved without visit tracking.** Preserve the [travel references](visual/approved/travel-07c-v2/SHA256SUMS). Use [v4](#batch-07c-v4) for the directional pad, grid and collision footprints. The manual Record Visit action in the [original study](visual/batch-07c-v2.sha256) and [v3 automatic discovery](#batch-07c-v3) are both retired. The isolated Party summary and Controls screens are placeholders. Party will open [Party and Skill Management](#batch-04e-v1). Menu will open the in-game pause menu. Its final entries remain open. The approval does not change title-screen save management.

1. **Placement.** Bind prompts and stops to the visible entrance or Enemy footprint. Keep routes interruptible and stop quietly at obstacles. This trial uses the two sampled maps and projected arrival positions. Verify interaction, saves and collision against the same anchors during integration. Check all 264 directed paths, the eight default encounter approaches with 64 player silhouettes facing both ways and the full road centerlines.
2. **Depth.** Draw trees, buildings, player and Enemies in ground order. Keep the front lip of doorways behind a character standing at the entrance. Check occlusion off the road and silhouettes on the road without fading. Use the established 160×160 trees and full-size stances.
3. **Motion and display.** Trial 360 native pixels per second with one continuous clock and whole-pixel drawing. The 60 fps clip is a fixed-time capture of the preview. Check motion on a physical phone during the playable rebuild. The landscape browser study compares 50 native frames on desktop and two emulated phones.

### Batch 07c v1

**Superseded by [v2](#batch-07c-v2).** Do not use the exposed Enemy sheets, encounter labels, distant stops or player-always-in-front drawing order. The [review package](visual/batch-07c-v1.sha256) includes an offline travel study, 44 native views and four comparison sheets. Review the Enemy positions, map symbols, travel controls, encounter inspection and cleared states. The selector above the game window changes review snapshots. Keep it out of the playable interface.

1. **Placement.** Seeds 14 and 13 retain the generated roads and 12 sites each. The preview extends the four approved water treatments and adjusts trees and off-road traversal to match. All 264 directed routes between distinct sites were reachable. The trees cleared the combined player silhouette at 24,442 positions along the road centerlines. Checked the eight Enemy approaches against all 64 player silhouettes facing both ways, on the encounter cell and its four neighbors. No overlapping opaque pixels in 5,120 comparisons.
2. **Travel.** Tap the route map to choose a destination or move freely. Red flags indicate optional encounters. This version exposed the Enemy catalog, which the designer rejected. Record a landmark without granting rewards or unlocks. After Victory shows a simulated win on each seed, verified through the game's save and restore functions. The defeated Enemy and flag disappear. Combat, services, dungeon entry and persistent saves are outside this review.
3. **Display.** Checked 292 panel states. Compared the 960×540 frames in offline Chromium on desktop and two emulated landscape phones at integer scale. Checked touch, keyboard, held movement, path interruption, blocked cells, landmark visits, Enemy inspection and landscape gating. Recheck full Journeys and physical phones during integration.

### Batch 07b v5

**Both studies approved.** Preserve the [eight location drawings and four waterway treatments](visual/approved/locations-07b-v5/SHA256SUMS) for the playable rebuild. Use the connected water examples in [Waterways](visual/approved/locations-07b-v5/Waterways.png). The isolated pools and earlier revisions in the [review package](visual/batch-07b-v5.sha256) are comparison material only. Review route map symbols and travel controls in [07c](#batch-07c-v1).

1. **Drawings.** Redrew Sunken Kiln, Lantern Weir and Glassmakers’ Arch. Added an entrance to Mill Town and mended the sails at Westwind Mill. Preserved the five visible heights and checked the ink and material transitions against the original B2 studies and approved trees. Bellwater, Flooded Belfry and Moon Orchard remain byte-identical to B2.
2. **Map context.** Verified placement and connectivity on the existing terrain for seeds 0–255. Checked the 24 gallery frames in desktop Chromium and two emulated phone profiles. The gallery retains local pools so the two design decisions can be reviewed separately.
3. **Waterways.** Used the same revised sprites, character and framing within each seed 0 comparison. Checked that the pier, mill outlet, both belfry outflows and weir meet connected water and that the arrival positions stay dry. The four local studies do not change world generation or traversal. A playable version would need regional placement, route map, collision and crossing checks.

### Batch 07b v4

**Revisions requested.** See [v5](#batch-07b-v5). The [review package](visual/batch-07b-v4.sha256) shows all eight locations together on a plain background and on Windmill Hills. The mill town is Honeyfield on seed 0 and Cloverhill on seed 3. The review covers the drawings, placement and existing route map symbols. No game integration.

1. **Art.** Verified byte-identical B2 drawings for Bellwater, Flooded Belfry and Moon Orchard. Applied the same native sampling, plum outlines, shaded edges and material treatment to Mill Town, Sunken Kiln, Lantern Weir, Westwind Mill and Glassmakers’ Arch. Checked the result alongside the four approved trees and eight original characters. Visible heights range from 150 to 200 px.
2. **Placement.** Moved the arch clear of the road and adjusted the mill town and weir for tight northern bends. Kept the travel cells fixed. Checked road centers, map bounds and land connectivity on seeds 0–255. On the first 16 layouts, verified 40,960 comparisons using all 64 models in both orientations. Each location retained over 99% of its silhouette in the exported scenes.
3. **Presentation.** Verified the crops, player pixels and joins of 200 individually rendered cells. All 24 frames matched the offline viewer at integer scales in desktop Chromium and on two emulated landscape phones. Live travel and physical devices remain for the playable checkpoint.

### Batch 07b v3

**B2 selected for [v4](#batch-07b-v4).** The [review package](visual/batch-07b-v3.sha256) compares B with B1, which changes only the outer two pixels of the drawings, and B2, which redraws all three with detailed stone, wood, metal and foliage. Retain B’s heights of 176, 200 and 150 px. No 07b artwork has approval for integration.

1. **Art.** Compared the three studies with the approved trees and all eight original characters at 1× and 2×. Checked edge lighting and material transitions in 3× gameplay crops. Adjusted excessive inner shadow on the B2 upper edges and preserved the softer transition to water. B2 has slightly different silhouettes, widths and colors.
2. **Context.** Verified that the B drawings and all six B screens are byte-identical to v2. Kept the same camera, Rowan and tree positions for each comparison. Checked framing and road cell centers across 16 layouts and both viewpoints. All 288 placement checks passed.
3. **Exports.** Verified every comparison crop, all 180 separately rendered cells and the unchanged B1 silhouette and interior. All 18 full screens matched the offline viewer at integer scales on desktop Chromium and two emulated landscape phones. Physical devices and live travel remain for the playable checkpoint.

### Batch 07b v2

**B preferred for further refinement.** A lost too much detail. See [v3](#batch-07b-v3) for the revised contours and shading. The [comparison package](visual/batch-07b-v2.sha256) tests three locations at two visible heights and two levels of detail. A simplifies the drawings at their existing heights. B uses the v1 source at a larger size. C uses the simplified drawings at the larger size. The other five locations have no revised drawings yet.

1. **Source.** Compared the original and new drawings with the eight reference characters at 1× and 2×. Visible heights change from 129 to 176 px for Bellwater, 172 to 200 px for Flooded Belfry and 135 to 150 px for Moon Orchard. Each pair preserves the proportions of its own source. The redraws also change some colors and silhouettes.
2. **Context.** Allowed room for the largest design, then held Rowan, the camera, roads and tree positions fixed for each comparison. All 384 checks across 16 layouts kept the three drawings in view on approach and at the travel cell. No drawing covered a road cell center. The changes affect preview copies only.
3. **Exports.** Verified the comparison crops, Rowan’s pixels, and 240 separately rendered cells. All 24 frames matched offline in Chromium on desktop and two emulated landscape phones. Live movement and physical device testing remain for the playable checkpoint.

### Batch 07b v1

**Scale and detail under review in [v2](#batch-07b-v2).** The [review package](visual/batch-07b-v1.sha256) shows Bellwater, the mill town, Flooded Belfry, Sunken Kiln, Moon Orchard, Lantern Weir, Westwind Mill and Glassmakers’ Arch. The mill town uses a waterwheel and keeps its generated name. Review the location drawings, roadside placement and proposed route map symbols. The stills show all eight markers for comparison. Check discovery, travel and Enemy states separately in 07c.

1. **Source.** Checked the eight 192×192 transparent canvases at native and double size against the original eight characters. Preserved the approved opaque B trees. Added banks to the pools and moved the arch beside the road to keep the northern approach clear.
2. **Placement.** Left travel cells fixed and adjusted trees on isolated map copies. Across 16 layouts, no marker covers a road cell center or extends beyond the map. Tested 64 models in both directions on the sites and adjacent roads. At least 94.8% of each marker remained visible behind the actor across 40,960 checks. The foreground tree check passed at 204,560 road positions. Connectivity and placement checks also passed on seeds 16–255.
3. **Exports.** Checked the sheets against 24 full frames, confirmed the player pixels and reassembled 160 cells without seams. Verified all 24 views and location labels offline in desktop Chromium and two emulated phone profiles at 1× and 2×. Check off-road overlap, movement and physical devices at the playable checkpoint.

### Batch 07a v4

**Uniform 160×160 trees and refined roadside placement approved.** The [approved files](visual/approved/roadside-07a-v4/SHA256SUMS) preserve the four [B trees](visual/approved/roadside-07a-v4/Trees-160.png), measurements, sample placements and [placement logic](visual/approved/roadside-07a-v4/verge.cjs.txt) as documentation. Keep the trees fully opaque. [Terrain and route map](#batch-07a-v1) remain separate decisions. The [review package](visual/batch-07a-v4.sha256) compares the same locations before and after static placement changes. Replanting a tree moves its blocked cell on the isolated map. Off-road paths can change. The game generator is untouched.

1. **Source and placement.** Verified the unchanged B atlas at 160×160. Checked native and enlarged views. Broke up straight rows, kept trunks on dry ground and moved tree bases away from the road. Across 16 maps, 4,265 trees retain their coordinates, 129 shift within their cells and 498 move to other cells. All 192 sites and 25,796 walkable cells remain reachable.
2. **Visibility.** Checked the full bounds of 64 models facing both ways at 204,560 pixel positions on the road centerlines. No foreground foliage overlapped. Immediately beside roads, the count of spaces obscuring at least a quarter of the original Rowan fell from 294 to 200. Light overlap is more common. A separate placement and connectivity check passed on seeds 16–255.
3. **Exports.** Verified the paired crops against 30 full frames, reassembled 120 cells and checked camera shifts. Matched 45 views in offline Chromium on desktop and two emulated phone profiles. Physical devices and live movement remain for the playable checkpoint.

### Batch 07a v3

**B selected for placement refinement.** The [comparison package](visual/batch-07a-v3.sha256) covers 11 matching views and two additional cases with heavy obstruction. Use the four 160×160 trees in [v4](#batch-07a-v4).

1. **Source.** Sampled the same four v1 drawings on separate 128, 160 and 192 px grids. The crowns are opaque. Only the trees and their shadows vary. The seven matching A screens and the original small atlas are byte-identical to v1.
2. **Visibility.** Held 4,892 tree positions, designs and orientations fixed across 16 layouts. Of 25,796 walkable positions, trees obscured at least half of the original right-facing Rowan at 0, 145 and 2,982 positions respectively. Among 3,149 road positions, the counts were 0, 15 and 237. Checked all 64 models facing both ways at five additional test positions per size.
3. **Exports.** Verified the comparison crops against 33 native screens and reassembled 108 individual cells. All 44 viewer frames matched at integer scales on desktop and two emulated phones in offline Chromium. Check movement and physical devices at the playable checkpoint.

### Batch 07a v2

**Mixed sizes and canopy fading rejected.** Use the [uniform studies](#batch-07a-v3) for further review. The [review package](visual/batch-07a-v2.sha256) pairs each of 11 routes with its small-tree version. Keep the existing 64×64 cells, travel rules and 128×128 characters.

1. **Art.** Preserved the four small trees byte for byte. Compared two new 192×192 drawings and two new 256×256 drawings against the eight reference characters. Visible heights are 97–118, 175–178 and 234 px. The meadow lineup uses a shared baseline for each row.
2. **Placement.** Checked the same 4,892 tree cells in 16 valley layouts. Lowered the shortest crowns beside paths, leaving 3,149 road centers and 192 location centers clear. A large crown hid a character on seed 2. Tested a local canopy fade where tall trees overlap a figure. All 64 designs faced both ways at five positions. Small branches still cover up to the lowest 19 px in the copse. The tall canopy example leaves the full figure visible.
3. **Exports.** Verified 175 cell joins against larger renders and checked shifted cameras. All 33 review frames matched the offline Chromium captures on desktop and two simulated phone profiles. Check the transition in motion, actual markers and physical devices during the playable rebuild.

### Batch 07a v1

**Windmill Hills terrain, route map and side panel approved.** The [preserved views and rendering references](visual/approved/windmill-hills-07a-v4/SHA256SUMS) use [v4](#batch-07a-v4) trees and placement. The original small trees are superseded. [Review package hashes](visual/batch-07a-v1.sha256) cover the native terrain samples, four tree drawings, provisional Windmill Hills panel and 16 views. The map shows the route network, river, tree cover and player position. Party and Menu are static examples. Entrances, towns, landmarks, Enemy markers and final controls remain for later submissions. These procedural samples do not count as hand-drawn tile totals.

1. **Source.** Used Windmill Hills H9 and the official eight for foliage. Compared the four canopies beside the eight stances at 1× and 2×. Drew grass, paths, water, banks and timber directly on the 64×64 world grid. Reduced the repetition of flowers and bridge posts. Reused the B1 Windmill Hills materials and direct headshot crops.
2. **Context.** Used [valley](../src/world/region.ts) seeds 0–15. Checked 32 crossings and 33,408 interior cell centers against water data. Moved same-row foliage behind the player after a face was obscured. Tested all 64 models both ways at the bridge, bank and grove. In the grove, lower branches overlapped up to 19 pixels of height, leaving at least 86% of the figure visible. All three primary views preserve every character pixel.
3. **Exports.** Reassembled 105 individually drawn cells without a differing pixel. Compared seven shifted views and included nine steps across the bridge. Shortened the review toolbar so a 3× density phone at 844×390 fits the full 2× game frame. Matched 48 offline Chromium captures on desktop and two simulated phones. Physical devices, live movement and game performance remain untested.

### Batch 06c v6

**Battlefield selection and formation layouts approved.** Preserve the [formation and target selection references](visual/approved/formations-06c-v6/SHA256SUMS). One through eight are visual examples and set no rules limit. [Review package hashes](visual/batch-06c-v6.sha256) cover the assignments, viewer and formation checks. Keep the existing [overworld encounter](../src/world/travel.ts) and [dungeon context](../src/dungeon/expedition.ts). These choices only affect presentation.

| Context | Battlefield |
| --- | --- |
| Bellwater | Riverside Plaza C4 |
| Causeway within four map rows of Lantern Weir | Autumn Weir W18 |
| Causeway farther north | Ferry Crossing W17 |
| Meadow | Windmill Hills H9 |
| Forge | Ember Foundry E7 |
| Dungeon with the kiln flag | Sunken Kiln K3 |
| Other Belfry dungeon | Flooded Belfry F3 |

1. **Source.** Preserved 50 input files and all 21 v5 duel, six and eight views by hash. Applied the four-row cutoff to the existing Causeway site on seeds 0–255. Of 1,536 location checks, 121 selected W17 and 135 selected W18. No extra encounters or mechanical rolls.
2. **Context.** Use these native foot rows in 136-pixel columns. One uses 367, two use 278 and 420. Space three, four, five and seven evenly from 200 through 520, rounding once per row. Six use 200, 244, 310, 378, 436 and 520. Eight use 200, 231, 271, 318, 367, 411, 448 and 520. Alternate left and right with the visible width contained in the Zone. Bring the target forward in place. These sizes test placement and impose no population cap.
3. **Exports.** Across 2,170 layouts and 62 occupant list cases, selected figures remained fully visible in the tested layouts. The closest overlap left 78.85% of an unselected figure visible. Matched 33 Chromium captures across desktop and two simulated phone profiles. Verify gameplay at the playable checkpoint.

### Batch 06c v5

**A and B approved with their adaptable UI.** Pair [Ferry Crossing W17](visual/approved/fields-06c-v5/bellwater-causeway-W17.png) with Ferry-Crossing and [Autumn Weir W18](visual/approved/fields-06c-v5/bellwater-causeway-W18.png) with Autumn-Weir in the [palette data](visual/approved/fields-06c-v5/colors.json). The [approval manifest](visual/approved/fields-06c-v5/SHA256SUMS) preserves both 680×540 fields, both leather textures, the palettes and the [panel comparison](visual/approved/fields-06c-v5/Panels.png) from the [reviewed package](visual/batch-06c-v5.sha256). Keep C · Keepers’ Lights W19 excluded. See [v6](#batch-06c-v6) for the separate assignment and formation proposal.

1. **Source and style.** Kept both native fields and the B1 leather pattern. A uses lake blue and sea glass. B uses maple red, copper and moss green. Olive neutral banners on B distinguish them from the red Target banner. Retained the brass, lettering, portraits and combat indicators.
2. **Context.** Checked 205 layouts per candidate across all five Combat Zones. Verified the six main views against v4 for unchanged figures, scenery below the banners and Acting and Target banners. Reviewed Reaction prompts, Battle Log, Skill and Tag details with the same 04b examples.
3. **Exports.** Matched 108 offline Chromium captures at integer scale on desktop and two emulated phone profiles. Physical phones and integrated gameplay remain untested.

### Batch 06c v4

**Superseded.** The designer dropped C · Keepers’ Lights W19. Exclude it and sheets containing it from visual references. The [v4 hashes](visual/batch-06c-v4.sha256) remain for provenance. Only A and B continued to [v5](#batch-06c-v5).

1. **Source and style.** Began three independent scenes from the official character sheet. Refined only each new scene with that sheet and reconstructed a single 680×540 grid. Inspected at 1× and 2×. A clears the rope from the rear row. B moves the maple lantern off the divider. C lowers the shrine roof to clear the badge. The smallest distant light still aligns with a Zone boundary.
2. **Composition.** Compared fixed character positions with the four style references and E7. Checked six and eight occupants across all Zones. The three studies retained identical B1 panel pixels in the matching views. 615 of 1,640 layout cases covered the new fields. No placement or targeting changes entered the game.
3. **Exports.** Verified 93 offline Chromium captures using desktop and two emulated phone profiles at integer scale. Reopened 118 PNGs and checked 150 hashes after extracting and rebuilding. All 23 asset tests passed, including the E7 approval check. Physical devices and integrated gameplay remain untested.

### Batch 06c v3

**Ember Foundry E7 approved.** Preserve the exact [680×540 brick courtyard](visual/approved/fields-06c-v3/ember-foundry-E7.png) for the later playable rebuild. The [approval manifest](visual/approved/fields-06c-v3/SHA256SUMS) matches the [reviewed source](visual/batch-06c-v3.sha256). Bellwater W13 and earlier Causeway studies are excluded, including as references for the restart. Leave the location assignments and crowd layouts open.

1. **Source and style.** Bellwater Causeway W13 restores the far shore, watermill and hills behind the sluice. Ember Foundry E7 uses shorter, staggered bricks and cooler foreground shadows. Reconstructed each entire scene on the original 680×540 grid and reviewed at 1× and 2×. W10 fell short of the source height requirement and supplied composition only. Verified both previous comparison frames by hash.
2. **Placement.** Checked the original eight at fixed positions, six and eight occupants in each Zone, and the rear row against the curb and steps. All 1,230 formation and target cases across six fields preserved Rowan, the selected figure and both portraits.
3. **Exports.** Verified 69 pixel matches across offline desktop and two emulated landscape phone profiles with the viewer loaded in memory. Reopened 113 PNGs and verified 155 hashes after extraction and reconstruction. Physical devices and integrated gameplay remain untested.

### Batch 06c v2

**Superseded by [06c v3](#batch-06c-v3).** Keep the [v2 hashes](visual/batch-06c-v2.sha256) for comparison. W9 and E5 are excluded from integration.

1. **Source and style.** Replayed the centered Quince Orchard reconstruction and reproduced C4, H9, F3 and K3 byte for byte. Started each new composition from the eight official sprites and refined it as a whole. Inspected the 680×540 fields with the same eight at 1× and 2×. W9 clears the rear row and keeps the lantern between the Zone II badge and the parapet. E5 carries hearth light and tree shade across irregular paving and subdues the waterfall behind the owl.
2. **Placement.** Checked 60 six- and eight-character placements across five Zones and six fields. All 1,230 encounter views preserved the selected target, Rowan and both portraits. The tightest unselected overlap still leaves 78.85% of B4 visible.
3. **Exports.** Verified 69 pixel matches at 1× and 2× in offline Chromium on desktop and two emulated landscape phones. Loaded the viewer HTML in memory. Reopened 106 PNGs and verified 142 file hashes after extraction and reconstruction. Physical devices and integrated gameplay remain untested.

### Batch 06c v1

**Superseded by [06c v2](#batch-06c-v2).** Keep the [v1 hashes](visual/batch-06c-v1.sha256) for provenance only. W1 and E1 are excluded.

| [Encounter context](../src/encounters/run.ts) | Proposed field | Reference |
| --- | --- | --- |
| `stage = bellwater` | Riverside Plaza C4 | West bank and quay |
| `stage = causeway` | Bellwater Causeway W1 · new | Lantern Weir water marks, slate road and teal leather |
| `stage = meadow` | Windmill Hills H9 | Westwind Mill and farmland |
| `stage = forge` | Ember Foundry E1 · new | Outdoor glassworks, arch and copper trim |
| Dungeon context without kiln | Flooded Belfry F3 | Water, arches and bronze bell |
| Dungeon context with kiln | Sunken Kiln K3 | Furnace and quenching channel |

The four [overworld stages](../src/world/travel.ts) and both entrances appeared on each of 256 valley seeds. The [dungeon context](../src/dungeon/expedition.ts) distinguishes interiors even though both use the same place key. Revisit moonlight in Batch 09.

1. **Source.** Reconstructed W1 and E1 on one 680×540 grid each. Checked the eight official characters at fixed coordinates and reviewed the new fields at 1× and 2×. Verified the 17 approved Journey creature drawings and direct crops. All retain their original colors.
2. **Context.** The first rear shadows landed on water or masonry. Moved the rear anchor to y=200 and staggered the figures without resizing. All 1,230 combinations of fields, formations, Zones and targets preserved the selected figure and both portraits. The closest overlap left 78.85% of B4 visible behind the selected Geode Scarab and its bracket. Review that overlap in `views/Tightest.png`. Crowd sizes are layout tests only.
3. **Exports.** Verified 57 pixel matches in offline Chromium across a desktop and two emulated phone profiles at integer 1× and 2×. Tested the HTML contents in memory because local file navigation was blocked. Reopened 91 PNGs and verified 114 file hashes after extraction and reconstruction. Physical devices and gameplay checks remain pending.

### Batch 06b Decision

**Closed by designer decision.** Prioritize unique base designs. Retire routine recolors across the catalog. No review is outstanding for 1A–8B and none of those palettes is approved for integration. Use the original colors of approved drawings. Keep the offline workflow available for an occasional, separately requested and reviewed exception. The adaptive interface and regional scenery colors remain part of the visual standard.

### Batch 06b v5

**Study only.** This [second sample](visual/batch-06b-v5.sha256) uses the unchanged [v4 workflow](../scripts/sprites/README.md#palette-pilot--06b). All four maps and both sets of swatches stay outside the game.

| Base | A | B | Check in both options | First trace corrections |
| --- | --- | --- | --- | ---: |
| C05 Reed Fox | 5A Lagoon | 5B Bramble | Mantle stitching, cream throat and transitions to dark feet | 74 |
| C06 Scarab | 6A Jade | 6B Garnet | Brass inlays, side ring, leather bindings and dark legs | 101 |
| C07 Rootling | 7A Morel | 7B Inkcap | Four caps, cream spots, scarf embroidery and fringe | 53 |
| C20 Snow Owl | 8A Rime | 8B Petal | Wing spots, pale facial disk, gold thread and tail | 38 |

1. **First pass.** Saved each initial trace before visual revision. With swatches fixed, 93 missed pixels were included and 173 returned to the original color. The inspector named 134 of these 266 coordinates directly. Compare `checks/Closeups.png` and `checks/Corrections.png`. The revised map is a proposal, so agreement between passes does not establish accuracy.
2. **Boundary review.** Checked isolated materials, protected areas, gray samples, five small patches and the darkest editable pixels. A retrospective dark overlay exposed 62 additional changes. Keep the Scarab’s two dark leather pixels inside the clasp. The 57 named regions rejected both wrong labels at all 1,838 positions. The 24 extra palette swaps found two unchanged highlights on Snow Owl with the borrowed 6B colors. Neither occurs in 8A or 8B.
3. **Export and display.** All 8,372 edited pixels stayed inside the maps. Alpha, contours, lightness order and 64×64 crops passed. Checked 144 placements across four battlefields. All 23 views matched on desktop and two emulated phone configurations. Physical phones remain untested. Passed 17 palette tests, 22 asset tests and the type check.

### Batch 06b v4

**Study only.** The [workflow](../scripts/sprites/README.md#palette-pilot--06b) and [eight options](#batch-06b-v1) are archived. Keep the [v4 study](visual/batch-06b-v4.sha256) outside the game. Each option still uses the original drawing, crop and swatches.

1. **Material decisions** — In `checks/Boundaries.png`, preserve the Postmaster’s neck above the five-pixel knot and use the uniform color below it. Continue Bellcat’s scarf behind the hanger while preserving the gold fastener. Follow the fur around its ear. Treat the Clock Owl’s gray tufts and shoulder recess as feathers and keep its brown cheek, brass pin and inlay separate. Close the one-pixel gap by the Lantern Frog’s toe. Review all 59 changed positions in both palettes against v3 in `checks/Corrections.png`.
2. **Review beyond earlier labels** — Inspect all 11 small disconnected pieces and 21 flagged neutral samples in `checks/Patches.png` and `checks/Grays.png`. The new checks independently flag the v3 scarf fragment, the larger neck strip and gray near the Owl’s temple and fitting. Also checked 53 boundaries, 34 local color matches, eight enclosed details and two single pixels. The 79 named areas cover 1,187 pixels. Reverting individual edits and testing both alternate codes at every named pixel caught all 59 reversions and all 2,374 incorrect assignments. These tests check consistency with recorded decisions. Artistic intent still needs review.
3. **Verification** — All 11,966 changes from the approved originals stayed inside the masks. Alpha, contours, lightness ordering and direct 64×64 portraits passed. Maximum absolute OKLab lightness drift was below 0.0018. Verified 144 placements in 18 combat views. All 23 review screens matched on desktop and two emulated phone configurations. Physical phones remain untested. Passed 17 palette tests, 22 asset tests and the type check. Rebuilt the package after extraction and verified 123 checksums.

### Batch 06b v3

**Superseded by [v4](#batch-06b-v4).** The [v3 study](visual/batch-06b-v3.sha256) conflated the neck, knot and uniform, missed a scarf fragment and left gray shading outside the feather mask.

1. **Drawing review** — See `checks/Corrections.png` for the far eyelid of Lantern Frog, Bellcat’s scarf behind the bell, Clock Owl’s brown face and breast under the brass and the Postmaster’s neck ribbon. Also checked the crown inlays, straps, small folds and lining. The maps now include 113 missed pixels, protect 86 again and reassign three. Both palettes reflect each change.
2. **Regression checks** — The new checks cover 60 named areas with 1,051 pixels plus 86 individual landmarks. Reverting each of the 202 corrected positions separately failed at the expected coordinate. A local color check independently identifies the old scarf patch behind the bell. Reviewed 34 color matches, 53 boundaries, eight enclosed details and three isolated details. See `checks/Comparison.json` for the exceptions. Future masks still require visual review.
3. **Exports and context** — All 11,894 changes from the originals stayed inside the intended masks. Alpha, outer contours and direct 64×64 crops passed. Maximum absolute OKLab lightness drift was below 0.0018. Verified 144 placements in 18 battle views, then compared all 23 screens pixel by pixel on desktop and two emulated landscape phones in offline Chromium. Physical phones remain untested. All 12 palette tests passed. Rebuilt from a fresh extraction and verified 119 checksums.

### Batch 06b v2

**Superseded by [v3](#batch-06b-v3).** The [v2 study](visual/batch-06b-v2.sha256) missed separated patches and included some protected browns in the brass.

1. **Drawing review** — Isolated each material and the protected pixels at native and enlarged scales. Corrected the frog’s cheek and legs, Bellcat’s feather tips and shins, Clock Owl’s fitting and dial edge and the Postmaster’s cuffs, uniform and leather. The four masks gained 431 missed pixels, returned 132 to their original colors and reassigned seven between materials. Both options use the same corrections.
2. **Regression checks** — All four old maps failed the new checks even with their old hashes accepted. They missed 54 of the 77 named sample points. All 77 now pass. Reviewed all 34 flagged transitions including diagonals, eight enclosed details and two isolated brass pixels. The package records each decision in `checks/Comparison.json`. See `Corrections.png`, `Changes.png` and `Isolation.png` in the same folder. The checks cannot establish artistic intent by themselves.
3. **Exports and context** — Checked all 131,072 frame pixels and eight direct headshots. All 11,840 color changes from the originals stayed within their assigned masks. Alpha and outer contours are unchanged. Maximum absolute OKLab lightness drift stayed below 0.0018. All 144 combat placements passed and all 23 screens matched on desktop and two emulated landscape phone configurations in offline Chromium. Physical hardware remains untested. Eight palette tests passed. Rebuilt and verified all 119 package checksums from a fresh extraction.

### Batch 06b v1

**Superseded by [v2](#batch-06b-v2).** The initial study compared the [material mask workflow](../scripts/sprites/README.md#palette-pilot--06b) and eight individual options. [Review manifest](visual/batch-06b-v1.sha256) · [Plan](ASSET-REBUILD.md#batch-06--cast-and-stages). Each option starts from its approved drawing. No new bases, drawn variants, gameplay changes or production approvals.

| Source | Materials | A | B |
| --- | --- | --- | --- |
| C02 Lantern Frog | Skin and mantle | 1A Jade | 1B Iris |
| C08 Bellcat | Fur, wing coverts and scarf | 2A Marmalade | 2B Bluebell |
| C17 Clock Owl | Feathers and brass | 3A Ember | 3B Moonlight |
| C01 caped Postmaster from 06a | Uniform, cape and cuffs | 4A Juniper | 4B Tide |

1. **Source** — Compared with the original eight and inspected the masks at up to 8×. Corrected skin boundaries, feather tips, dial trim and the satchel clasp. The four native masks designate two materials each. Every 64×64 portrait is the same direct crop of its 128×128 frame.
2. **Context** — Tested the three rows in each of four battlefields with four, six and eight occupants and four selected targets. All 144 renderings retained the same placement and selected portrait geometry. The viewer includes 18 of those scenes, four detailed comparisons and an overview. All 23 screens matched the PNGs in offline Chromium at desktop and simulated 844×390 phone sizes with device pixel ratios 2 and 3. Hardware testing remains open.
3. **Exports** — Verified all 131,072 frame pixels across the eight proposals. All 11,242 changed pixels fell inside the masks. Alpha and outer contours stayed identical. Maximum absolute OKLab lightness drift was below 0.0018 on a 0–1 scale. No neighboring pixels with an original lightness difference of at least 0.01 reversed order. Four tool tests passed. The eight frame and portrait pairs use 154,717 compressed bytes and 640 KiB decoded. Rebuilt from an extraction and verified the complete 113-file manifest.

### Batch 06a v1

**Designer approved A1, B1, B2, B3, A4 and B4 with their direct portraits.** The [approved subset](visual/approved/cast-06a-v1/creatures.json) preserves both drawings where two were approved. All 12 individual [approved files](visual/approved/cast-06a-v1/SHA256SUMS) match the [reviewed exports](visual/batch-06a-v1.sha256) byte for byte. The two new sheets contain only these six selections. Retire A2 and A3, their portraits and mixed exports containing either, including the original Riverside selection. [Batch plan](ASSET-REBUILD.md#batch-06--cast-and-stages)

| Family | Approved artwork | Retired artwork |
| --- | --- | --- |
| C01 · Undead Courier | A1 scarf and B1 cape Postmasters | — |
| C04 · Gryphon | B2 crested Ibis Gryphon | A2 hooded Ibis Gryphon |
| C06 · Scarab | B3 upright Geode Scarab crystals | A3 open shell |
| C25 · Porcelain carp | A4 blue and white, B4 celadon | — |

Count the two carp as one new Independent Skill base and one extra drawn form for the existing Tea Spirit role. C19 stays retired. Both carp and both Postmasters remain available for the rebuild. No default appearance, encounter changes, additional palettes or gameplay integration were approved.

**Original submission checks**

1. **Source** — Used the original eight approved characters as the sole generation reference. Checked one direct sheet against the originals at native size and 2×. Verified 32,552 opaque pixel samples before palette treatment, eight connected silhouettes, hard alpha, a common ground anchor and eight 64×64 direct crops. The new carp studies have a 14-pixel lift. Keep C19 retired.
2. **Context** — Checked all eight figures in four scenes with one, six and eight occupants in Zone III. Reordered the sample group to separate fins from the gryphon’s crest. Overlap remains visible at eight. The selected figure draws in front and corners can overlap a neighbor. The 04b numbers and targeting state are layout samples. The separate Riverside view combines B1, B2, A3 and B4 for discussion.
3. **Exports** — All 22 viewer scenes matched the source PNGs pixel for pixel in offline Chromium on desktop and at simulated 844×390 with device pixel ratios 2 and 3. Checked touch, keys and rotation. Physical phones remain untested. Rebuilt the art and viewer from an extracted copy and verified the 119-file manifest.

### Batch 05 v1

**Approved with exclusions.** Keep the [movement reference and seven views](visual/approved/combat-05/SHA256SUMS). Use [the clean 82-file package](visual/batch-05-approved.sha256) for isolated review. Keep idle figures still. Use brief lunges, Damage recoil, defensive movement and movement between Combat Zones. Retain the 04b targeting corners, Damage Value and AP changes, Reaction choices and Battle Log. Present Banes and Boons by name, variables and Magnitude in text.

Omit combat icons and symbols, elemental impacts, shield overlays, Recovery and defeat effects, particles, floating numbers and projectiles. These exclusions carry through full production. The clean preview passed 1,308 frames over 102 transitions, four resting-frame comparisons and desktop plus two simulated phone checks. It includes 11 paired views and a 401-frame clip at 24 fps. The extracted archive passed checksum verification. No gameplay integration or publication.

**Historical checks only.** The [original 114-file study](visual/batch-05-v1.sha256) mixed movement with rejected artwork. Its mixed exports and rejected assets are retired. The following counts describe that earlier study.

1. **Source** — Reused the approved 04b v3 combat examples. Checked the eight source sprites and four battlefield palettes. Refined Cold, the shield and Recovery for distinct silhouettes. Revised Fatigue, Misfortune, Move and Charges. The proposed sheet covers four Banes, four Boons, four resources and four controls. Skill names and Tags remain text.
2. **Context** — Limited recoil to the space inside the targeting corners. Checked 1,584 frames across 114 transitions and compared four resting views pixel for pixel. Tested the pending Reaction, Pass, late Defend, Recovery, movement into an eight-occupant Zone, defeat, replay, skipping and reduced motion in desktop and landscape phone Chromium. Hardware review is pending.
3. **Exports** — Compared the 16×16 cells with their atlas and all 47 local impact cells with their 96×96 source frames. Checked 1× and 2× outputs, 424 video frames and the extracted archive. Type checks and 20 asset tests passed. [Batch plan](ASSET-REBUILD.md#batch-05--combat-feedback)

### Batch 04f v4

**Approved.** Keep the [nine connected views](visual/approved/interface-04f-v4/SHA256SUMS) alongside the retained v3 menus. Use v4’s New Journey selection on launch. In the [offline preview](visual/batch-04f-v4.sha256), New Journey opens the 64-character gallery and naming controls. Back cancels without writing a record. Rolled Builds leads to Begin Journey, which adds a separate temporary save and opens Bellwater.

Continue opens the picker even for a single save. Selecting a record and pressing Continue goes directly to the saved scene or pending choice. Mira opens at Deployment. All five Combat Zones use outcomes checked against the Journey engine. The preview uses approved battlefield art for town and overworld context until those scenes are available. It does not run gameplay or access live storage.

Verified 356 layout checks, three Chromium configurations, cancellation, export and import, reopening a single save, and restoring the pending Deployment. Type checks and 19 asset tests passed. Physical device testing remains open.

### Batch 04f v3

**Approved with two subsequent retirements.** Use the [22 retained views](visual/approved/interface-04f-v3/SHA256SUMS). The intermediate prompts `08-Resume.png` and `11-New.png` were retired in [v4](#batch-04f-v4).

Only the removed line changed in the native render. The other 23 images were byte-identical to v2. Verified 94 layout checks, 1× and 2× display, type checks, 19 asset tests and the extracted [55-file preview](visual/batch-04f-v3.sha256). No gameplay integration or publication.

### Batch 04f v2

**Approved with the [v3 correction](#batch-04f-v3).** The [55-file package](visual/batch-04f-v2.sha256) includes 24 numbered views, three captures, nine sample files, the offline preview and source. Continue opens the picker. Manage Saves handles only export, import and deletion. Settings has no save shortcut. The study adds imports as separate records and shows three entries per page.

1. Verified approved P01–P04 stances and literal headshots. The right-side panels conceal the fixed figure in a horizontal mirror of The Crossing. Keep sprites, lettering and the original title menu unchanged.
2. Passed 94 layout checks, with mouse, keyboard, emulated touch and pixel comparisons at 1× and 2×. Verified that cancelling, duplicate imports, deletion, export and recovery preserve unrelated records. Six samples round-tripped and three invalid files were rejected.
3. All 55 regenerated hashes matched the extracted package. The preview uses memory only. Production storage, sound, updates, physical devices and live play remain outside this review.

### Batch 04f v1

**Superseded.** The [53-file study](visual/batch-04f-v1.sha256) used a single autosave and duplicated Manage Saves in Settings. Follow [04f v2](#batch-04f-v2) for the revised structure.

1. Checked the approved Crossing art and P01 and P02 frames and headshots. Replayed four current Journey samples from seeds 133 and 237, including pending Deployment. Verified rejection of three broken or incompatible files.
2. Passed 93 layout checks. Exercised sample export, import, cancellation, recovery, keyboard, mouse and emulated touch. Chromium matched 1× and 2× pixels offline. Browser policy blocked direct file navigation, so the tests loaded the exported HTML as page content.
3. Regenerated the extracted package and matched all 53 files. Type checks and 18 asset tests passed. Sound, storage failures and update activation are simulated. No production storage, hardware or live playtest changes.

### Batch 04e v1

**Approved.** The designer approved [all 20 screens](visual/approved/interface-04e-v1/SHA256SUMS). The isolated [38-file review](visual/batch-04e-v1.sha256) includes the offline preview, 20 numbered screens, three browser captures and source. Select Rowan, Cog or Glim to inspect their entries. Changing the selection keeps the current category and leaves deployment alone. A gold diamond marks a Skill for Improvement. The Party menu offers equipment transfers in town. Keep paid services and progression decisions in Batch 08.

**Location.** Show the current town, overworld region or dungeon battlefield and its matching interface palette. The Riverside backdrop is fixed only for the review.

1. Matched P01, C17 and C18 to the approved frames and direct 64×64 portraits. Retained Riverside Plaza C4, B1 Brass and the 04d v5 frame inset. The inspection scene stays constant across samples.
2. Seed 133 supplied five scenarios and nine saved states. Verified 12 town transfers with four Uses remaining, two blocked attempts on the road, cancellation, empty categories and a synthetic three-page list. Offline Chromium checked 75 lists, 127 detail views, 535 Tag views, keyboard, mouse and emulated touch. The 844×390 phone simulations at DPR 2 and 3 matched 1× and 2× respectively. Desktop matched 2×. Physical devices remain untested.
3. Rebuilt the extracted files and matched all 38 hashes. Type checks and all 16 asset tests passed. No gameplay integration or publication.

### Batch 04d v1

The isolated review package `Batch-04d-v1` contains [these exact files](visual/batch-04d-v1.sha256). Each row of `Roster.png` maps to one of `sheets/A` through `sheets/F`. Each folder includes the proposed frames, headshots, atlases, crop coordinates and five comparisons. Use the P numbers for exceptions. P01–P16 refer to the unchanged Source Grid and approved Direct Sheet D. The new **04d-D** covers P41–P48. These numbers identify artwork only.

**Decision.** The designer approved every player character. The [48 poses and direct headshots](visual/approved/players-04d-v1/SHA256SUMS) complete the 64 bases. Every new atlas and individual PNG matches v1. Only the six frame indexes changed approval status. The designer selected [Gallery A](visual/approved/interface-04d/Gallery.png) with the fixed-appearance message removed and approved [Rolled Builds](visual/approved/interface-04d/Rolled-Builds.png). Keep the appearance rule and the [approved Skill and Tag views](visual/approved/interface-04d/SHA256SUMS). Riverside and Catalog were not selected. The original confirmation needs revision.

1. **Artwork.** Generated six original sheets through the Direct Sheet D workflow. Replaced the opaque fourth attempt. Reviewed poses, props, faces, edges, shading and direct crops at native size and enlarged. Omitted three isolated samples by P39’s glasses. Each pose is a single connected silhouette on a 128×128 transparent frame, 100–105 px high, anchored at (64, 126). No palette variants or additional appearances in this batch.
2. **In context.** Compared each set with the 16 approved models. Rendered all six groups of eight in each of five Combat Zones across the four approved stages. Tested all 64 selections across three layouts and the confirmation screen. Used seed 133 for three Rolled Builds. Checked all 18 purchases, six nested Skill and Flaw entries and 114 Tag buttons. Adjusted the longest Tag layout to keep the return control clear. Offline Chromium preview checks covered touch, mouse and keyboard, including exact 1× and 2× screen captures at 844×390 with DPR 2 and 1920×1200 with DPR 1. Mobile was emulated.
3. **Files.** Verified 64 distinct RGBA hashes, 48 new direct 64×64 crops, atlas cells, binary alpha and integer enlargements. The 12 proposed atlases total 932,791 bytes, or 3.75 MiB decoded as RGBA. Rebuilt the extracted archive. All 201 file hashes matched. See the included `README.md` for reproduction. Hardware, production integration, map traversal, save behavior and live Pages checks remain outside this review.

### Batch 04d v6

**Approved.** The [nine revised screens](visual/approved/interface-04d-v6/SHA256SUMS) use the approved [Party status strip](visual/approved/interface-04e-v1/12-Solo.png) on Begin Journey. The [33-file mock-up](visual/batch-04d-v6.sha256) reads the selected Journey's starting Wealth and wound status. Combat retains its AP display.

1. All three seed 133 builds start at 0 Damage Value and 100 Wealth. Only the 264×28 status area changed in the exported screens. The new strip matches the approved Party pixels exactly.
2. Tested 64 models and three builds with ordinary and long names. All 192 combinations retained both eight-pixel borders. Offline Chromium matched 1× in phone emulation and 2× on desktop. Physical testing is pending.
3. Regenerated the extracted package and matched all 33 hashes. Type checks and 17 asset tests passed. No gameplay integration or publication.

### Batch 04d v5

**Approved.** The designer approved the Riverside layout subject to fixing the AP strip. The [approved files](visual/approved/interface-04d-v5/SHA256SUMS) include the [reported character](visual/approved/interface-04d-v5/P41.png), [Begin Journey](visual/approved/interface-04d-v5/Riverside.png), [Rolled Builds](visual/approved/interface-04d-v5/Rolled-Builds.png) and Universal Skill details. Keep [Gallery A](visual/approved/interface-04d/Gallery.png) unchanged. The [04d v6 request](#batch-04d-v6) supersedes the AP preview. Retain the frame geometry.

1. The 264 px strip occupies x = 688 through 951 in the 280 px side panel. Both edges retain the full eight pixels of trim. Pixel comparisons with v4 found changes only in the four columns at x = 952–955 within the AP strip.
2. Verified both frame edges with ordinary and long names across 64 characters and three builds. Offline Chromium matched native scale on an emulated phone and 2× on desktop. Physical device testing remains part of the playable rebuild.
3. Verified the extracted [33-file package](visual/batch-04d-v5.sha256), type checks and 16 asset tests. No gameplay integration or publication.

### Batch 04d v4

**Superseded by v5.** The [Riverside Plaza preview](visual/batch-04d-v4.sha256) adds clickable Health and Stamina totals to all three Rolled Builds and to Begin Journey. The approved Gallery and earlier Rolled Builds reference remain intact. The confirmation shows only the chosen character, without build number or BP.

1. **Source.** Compared three native crops of Riverside Plaza C4. The top 680×346 area preserves the bridge and town. Centered the character by visible bounds. Verified P01 and P18 against the native poses and field. P01’s 64×64 headshot and 72×72 frame match the 04b combat card. The 280 px side panel shows the pre-turn state, with a Preview strip in place of the turn indicator.
2. **In context.** Imported seed 133 directly from the build and combat modules. Health and Stamina are 35/65, 52/48 and 43/57. The six purchases are unchanged. Checked 192 combinations, 24 Skill entries, six nested entries, all 120 Tag controls, return navigation and exact scaling on desktop and an emulated landscape phone.
3. **Files.** Reopened the package and verified all 32 file hashes. Gallery still matches the approved reference. No production integration, hardware playtest or deployment.

### Batch 04d v3

**Superseded by v4.** The [revised Wide View](visual/batch-04d-v3.sha256) centers the portrait between the name and buttons. Omit the build number and BP from the final confirmation. Leave Rolled Builds and Skill details intact.

1. **Source.** Reused the [04b combat portrait](visual/approved/interface-04b-v3/10-Combat-1x.png) geometry, corners and backing. The 72×72 frame and 64×64 headshot scale together to 144×144 and 128×128. The complete P01 frame and portrait match the combat reference at 2×, excluding the four open corners that show the panel underneath.
2. **In context.** Checked 192 model and build combinations, plus inspection and return paths. Verified pixel scaling in offline Chromium on desktop and an emulated landscape phone. The bridge, Skill list and action buttons match Wide View v2.
3. **Files.** Verified all 26 listed files in the extracted archive. Gallery and Rolled Builds still match their approved images. Physical device and game checks remain pending.

### Batch 04d v2

**Superseded by v3.** The [isolated review files](visual/batch-04d-v2.sha256) cover Begin Journey only. Compare 1 · Side Panel, 2 · Compact Window and 3 · Wide View with P18, Rowan and Build 1. Preserve the chosen character, name and build while viewing Skills. The review control above the canvas is outside the proposed interface.

1. **Source.** Used the approved native Crossing, leather, lettering, player poses and literal headshot crops. Removed the appearance reminder from Gallery A and used the space for a taller scene preview. Each confirmation shows the selected model only, its six Skill names and one Begin Journey control.
2. **In context.** Verified all 64 Gallery selections and 576 confirmation combinations across three layouts and three seed 133 builds, including a 20-character name. Checked Skill and Tag inspection, Independent entries, return paths, selection retention and controls. Captures of all three layouts matched the canvas at 1× on a simulated 844×390 landscape phone at DPR 2 and 2× on a 1920×1200 desktop at DPR 1. Hardware testing remains pending.
3. **Files.** Reopened the archive and verified all 33 hashes. Rolled Builds matches the approved screenshot byte for byte. Type checks and all 15 asset tests passed, including the new player and interface reference checks. No change to game assets, saves, gameplay or deployment.

### Launcher Study 01

The designer approved [B · Full Title](visual/approved/launcher-01/B-Full-Title.png) for the PWA launcher. The master and 192 px export match the [original review files](visual/crossing-launcher-01.sha256). Verified the 192 and 512 px install exports against the 48×48 master pixel by pixel. Both stay outside the Milestone 8.5 build. The former Twin Flames install exports are retired.

1. **Artwork** — Drew the three candidates at 48×48. Checked the approved title, eight characters and four environments. Refined the staff, scarf, skyline, spacing and gold initial for small sizes.
2. **Context** — Compared square, round and rounded views in Chromium, including a safe-area crop and light and dark backgrounds. A retains the scene, B loses legibility at tab sizes and C retains the clearest initial. Physical launcher behavior remains untested.
3. **Files** — Rebuilt the three masters from the extracted archive. Checked 22 PNGs, six exact enlargements, both reference scales, the approved title and all four comparison columns. Verified the original 32 file hashes.

### Favicon Study 01

The designer approved [01 · Golden M](visual/approved/favicon-01/01-Golden-M.png) as the 16×16 browser favicon. `public/favicon.png` matches `native/01-Golden-M.png` in `Favicon-Study-01.zip` byte for byte ([file hashes](visual/favicon-study-01.sha256)). Twin Flames is fully retired. The two PWA install files remain unchanged.

1. **Artwork** — Drew 01 Golden M, 02 Winged Star and 03 The Crossing on individual 16×16 grids with colors from Full Title. Compared them with the title screen and eight official sprites in `context.png`.
2. **Context** — Verified each drawing in light and dark tab mock-ups and at 12× in offline Chromium at 1× and 2× display density. Golden M reads most clearly at tab size. Physical device checks remain open.
3. **Files** — Rebuilt all three candidates from the extracted archive, checked transparency, palette and exact 2× and 12× copies, and verified all 22 file hashes. The favicon stays outside the Milestone 8.5 build.

**Pages verification** — [Published the approved icons](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/49933250394) over the live Milestone 8 playtest (`a02c9d6`). The only changes were the three PNGs, their links in the page and manifest, and the offline cache (`8dc56d7ecf37e015`). Verified Save & Update locally. On Pages, checked every file against the tested release and confirmed the game and all icon requests loaded online and offline in Chromium. Physical home screen behavior remains untested.

### Interface 04c v5

**Approved.** The [six reference files](visual/approved/interface-04c-v5/SHA256SUMS) preserve the scene, full-size wordmark and four menu states. Start directly on the menu. The prior Press Start screen, reduced wordmark and Atlas are excluded.

Open `Review.html` in `Batch-04c-v5.zip` ([file hashes](visual/batch-04c-v5.sha256)). The menu opens under the large title with New Journey highlighted. Preview all four selections by keyboard, pointer or touch. No game actions or save access.

1. **Artwork** — Compared the spacing at 1× and 2×. Kept the v4 scene and full-size wordmark. All pixels outside the menu and removed prompt regions matched the original Crossing screen. The highlight clears Rowan throughout.
2. **Context** — All 20 offline Chromium frames matched the exports across two desktop and three simulated phone configurations. Checked keyboard, click, tap, rotation and minimum size handling. No physical phone test.
3. **Files** — Rebuilt the extracted archive. Verified 22 PNGs, five exact enlargement pairs, four distinct menu states and 32 file hashes. The game and launcher remain unchanged.

#### Twin Flames launcher review (superseded by Launcher Study 01)

Compared the approved icon with The Crossing, the Source Grid characters and all four environments. The gold light echoes the wordmark and the masonry reads like the arches of Flooded Belfry and Sunken Kiln. At this stage the existing launcher was retained. Both install exports reproduce the 48×48 master with nearest-neighbor sampling.

The doorway and both flames remain distinct at 48–96 px under common simulated launcher masks. The guaranteed central safe area excludes the top of the jewel surround and the lowest steps. At 16 px the two flames merge into the arch. A dedicated tab favicon would require separate review. No physical installation check or export changes.

### Interface 04c v4

Open `Review.html` in `Batch-04c-v4.zip` ([file hashes](visual/batch-04c-v4.sha256)). Press 1 for The Crossing or 2 for The Atlas. Both propose a Press Start screen followed by the four Journey menu choices. Tap or press Enter to open the menu. Tap an option or use the arrow keys to preview it. Escape returns to the title. Nothing loads or writes a save.

1. **Artwork** — Compared both full landscapes and new lettering with the eight Source Grid sprites and four approved battlefields at 1× and 2×. Refined the letters, cleared the map ornament from the ridge and checked Rowan at the original scale and anchor.
2. **Context** — Fixed an unintended selection when opening the menu under a stationary pointer. All 50 offline Chromium captures matched the exports across two desktop and three simulated phone configurations. Checked keyboard, mouse, touch and the portrait and minimum size guards. No physical phone test.
3. **Files** — Rebuilt from the extracted archive and verified 41 PNGs, seven exact enlargement pairs, ten screen states and 56 file hashes. All visible Rowan pixels matched in every Crossing state. Game, deployment and launcher remain untouched.

### Interface 04c v3

Open `Review.html` from `Batch-04c-v3.zip` ([file hashes](visual/batch-04c-v3.sha256)). Compare 1 · B6 at battlefield density, 2 · B6 with doubled scene pixels and 3 · Original B5. Both B6 versions reserve the rightmost 280 pixels for the wordmark and menu. The 340×270 scene is a comparison only. The approved battlefield standard remains 680×540.

1. **Artwork** — Reviewed four complete gate studies. Simplified the arch, foliage and lighting, brought the water forward and redrew the wordmark for the panel. Compared both reconstructions against the eight sprites and all four locations.
2. **Context** — Matched the full 280×232 B5 menu in each selection state on both grids. All 60 offline Chromium captures matched their exports on two desktop and three simulated phone configurations. Checked touches, clicks, keys and portrait handling. No physical phone test.
3. **Files** — Rebuilt from the extracted archive, decoded 47 PNGs and verified seven exact enlargement pairs, 12 distinct selection states and all 60 file hashes. No game integration, deployment or launcher change.

### Interface 04c v2

Open `Review.html` in `Batch-04c-v2.zip` ([file hashes](visual/batch-04c-v2.sha256)). Switch between 1 · Leather Menu, 2 · Open Menu and 3 · Original B. The first two share the same fifth scene and redrawn title. The designer requested the Twin Flames launcher as inspiration. Its exports remain unchanged and reserved for launcher use.

1. **Artwork** — Reviewed five whole scenes. Reconstructed the final entrance on one 960×540 grid. Compared native and enlarged views against the eight official sprites, four selected locations and Flooded Belfry interface. Moved bright leaves away from the title, separated the Ts and kept the torches on the gate. The open variant leaves text over roots and leaves. The leather panel gives it a consistent background.
2. **Context** — All 60 offline Chromium captures matched the 12 selection frames across two desktop and three simulated landscape phone configurations. Checked tapping, clicks, keys, screen rotation and integer scaling. The 38×38 sample of the selection gem and bevel matches the combat control exactly. No physical phone test.
3. **Files** — Rebuilt from the extracted archive. Reopened 49 PNGs, verified seven 1× and 2× pairs and checked all 64 manifest hashes. No game integration or deployment.

### Interface 04c v1

Open `Review.html` in `Batch-04c-v1.zip` ([file hashes](visual/batch-04c-v1.sha256)). A · The Long Road, B · The Hollow Gate and C · Skybound each have a distinct scene, wordmark and menu. Switch with A, B or C. Arrow keys, pointer and touch preview the four selections. The viewer has no game actions or save access. The Twin Flames launcher icon remains approved and unchanged for a later comparison.

1. **Artwork** — Compared all three wordmarks with the eight official sprites at 1× and 2×. Separated the Ts in A and refined the space around C’s wings. The menu uses the approved combat lettering.
2. **Context** — All 60 offline Chromium captures matched the 12 selection frames across two desktop and three simulated phone configurations. Side controls preserved 2× display on both 3× density phones. Checked keyboard, pointer, touch and landscape gating. No physical phone test.
3. **Files** — Reopened 31 PNGs and verified all 39 file hashes after rebuilding the artwork and viewer from the archive. Checked transparency, menu bounds and all four 1× and 2× pairs. No game integration or deployment.

### Interface 04b v3

The designer approved v3 for turn controls, the side panel Battle Log and Skill and Tag details. The [reference manifest](visual/approved/interface-04b-v3/SHA256SUMS) preserves all 26 native views. Use v3 for control placement wherever it differs from v1.

Open `Review.html` in `Batch-04b-v3.zip` ([file hashes](visual/batch-04b-v3.sha256)). View 10 restores Move and End Turn under Use. The target card opens the list. Battle Log stays at the top right of the side panel. Views 16–26 cover changing Zones, confirming End Turn, Reactions and target selection. The separate turn example stops before the next actor.

1. **Artwork** — Compared view 15 with the eight reference sprites. The full 680×540 battlefield matches all ten approved 04b v1 views. Adjusted bright leather behind names on the second page after Rowan moves into a crowded Zone.
2. **Context** — Checked movement and the Action Point Threshold against SRD 35 and the headless engine. Verified 2,364 turn states, 1,072 rendered states and 189 offline Chromium captures across two desktop and three simulated phone configurations. Minimum sampled text contrast was 5.27 to 1. No physical phone test.
3. **Files** — Replayed the fixtures and rebuilt the viewer and 26 native and double-size pairs with identical output. No game integration or deployment.

### Interface 04b v2

Open `Review.html` from `Batch-04b-v2.zip` ([file hashes](visual/batch-04b-v2.sha256)). Select a Skill in the Battle Log, read a Tag, then use Back to retrace the steps or Close to return to combat. The two seed 15 examples each show one exchange. The viewer has no multi-round history.

1. **Artwork** — Compared the new windows with the eight reference sprites and four battlefield palettes. The ten approved v1 views match outside the new Battle Log button. See 01–03 for the main views, 04–09 for timing and damage, 10–14 for navigation and 15 for the reference comparison.
2. **Context** — Replayed the headless examples and checked four Skills, 19 Tag placements and 13 rules from the pinned SRD 35 Tag Library. Tested 812 states including inspection during Reactions and self-targeting before resolution. Minimum sampled text contrast was 5.27 to 1. Offline Chromium matched 109 captures at two desktop and three simulated phone sizes. No physical phone test.
3. **Files** — Verified 15 native and 2× pairs pixel by pixel. The package includes the renderer, fixtures and screenshots. No game integration or deployment.

### Interface 04b v1

The designer approved the 04b v1 interactions. The [reference manifest](visual/approved/interface-04b-v1/SHA256SUMS) preserves views 01–10. Open `Review.html` in `Batch-04b-v1.zip` ([file hashes](visual/batch-04b-v1.sha256)). The two examples use separate headless checkpoints with seed 15. The larger groups exercise visibility and selection only. They do not set encounter budgets.

1. **Artwork** — Compared eight arrangements at native size and checked the final poses at 2×. Preserved the approved poses, 64×64 headshots, 04a v11 A corner pixels and four scene palettes. See images 01–03 and 12–13 for the list, confirmation, reference sprites and each target.
2. **Context** — Images 04–11 cover the Reaction windows, results, late Defend, out-of-range target, six occupants and duel. Verified the recorded choices with the pinned SRD 35 rules snapshot and Crawl's headless encounter code. Checked 416 rendered states. Minimum sampled text contrast was 5.27 to 1. Offline Chromium matched 66 frame captures at two desktop and three simulated phone sizes. No physical phone test.
3. **Files** — Rebuilt the extracted package and verified 81 hashes, reopened 69 PNGs and checked 13 native and enlarged image pairs pixel by pixel. No game integration or deployment.

### Interface 04a v11

**Designer approved 04a v11 A · Fine Brass** with the B1 Brass panel and four battlefield palettes. The [approved manifest](visual/approved/interface-04a-v11/SHA256SUMS) preserves the corner glyph and four full combat views from [the reviewed batch](visual/batch-04a-v11.sha256). The views are visual references only. Use A in the original offline viewer. Its default B, images 01–05 and the flat v10 corners are excluded.

1. **Artwork** — Compared six outlines at native size and 2×. Shaded the upper and lower corners separately with B1's brass palette. Verified unbroken outlines and clearance around the Lantern Frog.
2. **Context** — Compared the three designs in four scenes. Checked crowded formations and the eight character references. Offline Chromium matched the renders at two desktop and three simulated landscape phone sizes. No physical phone test.
3. **Files** — Only the corners differ from v10, by 448 pixels for A and 592 for B per duel. Panels and crowded scenes match v10 byte for byte. Rebuilt the archive, verified 68 hashes and reopened 51 PNGs. No integration or deployment.

### Interface 04a v10

Open 06 in `Batch-04a-v10.zip` ([file hashes](visual/batch-04a-v10.sha256)) for the Sunken Kiln comparison. Open 05 for all four targets, 01–04 for the full duels and 07 for the eight character references.

1. **Artwork** — Compared five sizes and weights at native scale and enlarged. Chose thin amber brackets with eight logical cells per arm and a dark outline. Kept the lower corners above the foot shadow. Checked symmetry and clearance around the Lantern Frog.
2. **Context** — Checked the four battlefield palettes and crowded formations. Verified offline Chromium captures at two desktop and three simulated landscape phone sizes. No physical phone test.
3. **Files** — All 1,127 changed pixels per duel were inside the previous and revised corner footprints. Panels and crowded scenes match v9 byte for byte. Rebuilt the archive, checked 62 hashes and reopened 45 PNGs. No integration or deployment.

### Interface 04a v9

Open 01–03 in `Batch-04a-v9.zip` ([file hashes](visual/batch-04a-v9.sha256)) for Windmill Hills, Flooded Belfry and Sunken Kiln. Open 04 for the original Riverside Plaza B1, 05 for all four panels, 06 for enlarged details and 07 for the eight character references. Use Riverside Colors in the offline viewer to switch the palette in place.

1. **Artwork** — Preserved B1’s drawing and brass, portraits, text, AP, damage and role indicators. Adapted the leather, gemstones, buttons and neutral Zone banners. Adjusted the Hills and Kiln banners to distinguish occupied roles at native size.
2. **Context** — Checked duels and eight characters in Zone III. Minimum sampled panel text contrast was 5.27 to 1. Verified offline Chromium captures at two desktop and three simulated landscape phone sizes. No physical phone test.
3. **Files** — Matched the B1 Riverside reference by hash. Verified all 20 panel labels and all 4,678 opaque portrait pixels per scene. Rebuilt the archive, checked 59 hashes and reopened 43 PNGs. No integration or deployment.

### Interface 04a v8

Open 01 in `Batch-04a-v8.zip` ([file hashes](visual/batch-04a-v8.sha256)) for B from 04a v7, B1 Brass and B2 Bronze. Open 02 for enlarged details, 03 for the eight official characters and 04 for the Combat Zone banners. The offline comparison switches between the three mock-ups at Riverside Plaza.

1. **Artwork** — Kept the B leather and bitmap letterforms. Drew the panel at 140×270, doubled it and overlaid the original headshots. Checked native and enlarged views, enlarged the AP pips, reopened the Target diamond and corrected Tag spacing.
2. **Context** — Checked the revised Zone banners, targeting marks, duel and crowded Zone III. Restored the original Zone divider tint. Matched Chromium captures to exports at two desktop and three simulated landscape phone sizes. No physical phone test.
3. **Files** — Matched the B panel, leather and both full scenes by hash. Verified all 20 panel labels and 4,678 opaque portrait pixels in each new study. Rebuilt the extracted archive, checked 46 hashes and reopened 31 PNGs. No integration or deployment.

### Interface 04a v7

Open 01 in `Batch-04a-v7.zip` ([file hashes](visual/batch-04a-v7.sha256)) for D4C Original, B Half Resolution and C Bold Clusters from left to right. Open 02 for the header and 03 for the eight characters alongside the panels. The offline viewer switches treatments in place at Riverside Plaza.

1. **Material** — Extended both 04a v6 drawings to the complete binding. Preserved the Fire Bolt sections and raw material strips by hash. Compared the new header, portrait rows and foot at 1× and 2×. Adjusted thread spacing and folds.
2. **Context** — Checked the duel and a crowded Zone III. Matched offline Chromium captures to the exports at two desktop and three simulated landscape phone sizes. No physical phone test.
3. **Files** — Verified the 04a v4 original by hash. All 76,452 pixels outside the leather match that panel for B and C. Rebuilt the extracted package, verified 44 hashes and opened 30 PNGs. No game integration or deployment.

### Interface 04a v6

Open 01 or 02 in `Batch-04a-v6.zip` ([file hashes](visual/batch-04a-v6.sha256)) to compare the eight original characters with A Fine Grain, B Half Resolution and C Bold Clusters. Open 03 for the stitches and leaves, 04 for the leather alone and 05 for the original D4C beside the studies. The offline viewer switches treatments in Riverside Plaza, including a crowded Zone III.

1. **Material** — Drew A and C on a 280×540 grid. Drew B at 140×270 and doubled the leather only. Reworked A’s shadows, simplified B’s lower curl and checked C’s wider leaf shapes against the embroidered hems. Only the leather behind Fire Bolt and its Tags varies.
2. **Context** — Inspected native and enlarged views. Compared offline Chromium captures to the exported pixels at two desktop and three simulated landscape phone sizes. No physical phone test.
3. **Files** — Verified all eight original sprites and the original D4C frame. All three treatments preserved every panel pixel outside the 36,304 exposed material pixels. Rebuilt the extracted package, checked 47 file hashes and opened 33 PNGs. No game integration or deployment.

### Interface 04a v5

Compare D4C on the left with D4C-R on the right in `Batch-04a-v5.zip` ([file hashes](visual/batch-04a-v5.sha256)). Open 01 for the side panels, 02 for enlarged details, 03 for Skill text and 07 for the full Riverside Plaza frames. The offline viewer switches panels in place across all four locations.

1. **Material** — Compared three whole bindings with the eight sprites and Riverside Plaza. The second kept both seams in the crop. Used the C4 reconstruction algorithm on one 280×540 grid. Applied the local dye, control shadows and small relief marks at native resolution.
2. **Context** — Reduced highlights around the stamped leaves and dimmed the pattern under the eight-Tag example. Checked the four palettes, prose and crowded view. Offline Chromium loaded the viewer in memory and matched frame captures to exports at two desktop and three simulated phone sizes. No physical device test.
3. **Files** — Matched six D4C reference frames by hash. All 18 checks preserved every pixel outside the two leather fills. Rebuilt the extracted package, verified 64 hashes and opened 46 PNGs. No game integration or deployment.

### Interface 04a v4

Compare D4 Original, D4A Soft Grain, D4B Saddle Tan and D4C Tooled Hide in `Batch-04a-v4.zip` ([file hashes](visual/batch-04a-v4.sha256)). The four columns in 01 show the same turn. Open 02 for the stitching and stamped details at 2×, or use `Compare.html` to change locations and inspect Skill text.

1. **Source** — Matched six D4 reference renders. Compared the leather with the eight official sprites at native and enlarged sizes. Grouped wear into folds, moved contrast toward the binding and shortened the pressed motif to clear Skill Total.
2. **Context** — Checked four scene palettes, Fire Bolt prose and an eight-Tag Skill with eight characters in Zone III. Offline Chromium loaded the viewer in memory. Captured frames matched the exports at two desktop and three simulated phone sizes. No physical phone test.
3. **Files** — Verified 61 hashes after rebuilding the extracted archive and opened all 48 PNGs. No pixels outside the panel surface and Tag inset changed in 36 panel checks. No integration or deployment.

### Interface 04a v3

Compare D0 Original, D1 Matte Paint, D2 Stained Wood, D3 Hewn Slate, D4 Book Leather and D5 Painted Silk in `Batch-04a-v3.zip` ([file hashes](visual/batch-04a-v3.sha256)). Only the panel surface and the Tag inset fill vary. The review controls in `Compare.html` sit outside the mock-up.

1. **Source** — Reproduced the original four scene exports, Fire Bolt summary and crowded formation. Compared the original sprites and panels at 1× and 2×. Moved strong grain to the edges and dimmed highlights on the painted silk.
2. **Context** — Checked each surface across four palettes, prose and an eight-Tag Skill. Fixed a rounding error at the field edge. Offline Chromium loaded the viewer contents in memory and matched the captured frames to PNGs at two desktop and three simulated phone sizes. No physical device test.
3. **Files** — Rebuilt the archive and verified 70 hashes. Two diagnostic passes identified the editable areas. No pixels changed outside the two fills. No gameplay integration or deployment.

### Interface 04a v2

Compare A–D in `Batch-04a-v2.zip` ([file hashes](visual/batch-04a-v2.sha256)). All four preserve the numeric values and remove the explanatory caption. D is recommended for review. Its gold divider meets the field at x = 680, the role and AP share a colored row, and one inset groups the ordered Tags. In `Inspect-D.html`, select Fire Bolt or a Tag to read its description. Tap the field or press 1–4 to compare environments. Combat commands remain static.

1. **Source** — Compared full trim, a single divider, split commands and inset Tags at 1× and 2×. Verified the original stances and direct crops pixel by pixel. Replaced the focus box that crossed the inset with gold corners.
2. **Context** — Checked the seed 5 replay, separate seed 22 Skill, eight occupants of Zone III and all four settings. Offline Chromium matched all four scenes at two desktop sizes and three simulated phone sizes. Tested seven reading controls, Back, keyboard focus, touch boundaries and orientation. The HTML was loaded in memory. The smallest Tag targets grew from 43×29 to 54×48 native pixels. Physical phone comfort remains untested.
3. **Files** — Rebuilt the extracted archive and verified all 54 hashes. Decoded 32 review PNGs, seven reference PNGs and five browser captures. No assets entered the game or Pages.

### Interface 04a v1

Review the single window, bitmap lettering and four palettes in `Batch-04a-v1.zip` ([file hashes](visual/batch-04a-v1.sha256)) before extending the design. The combat commands are static. Only the Skill and Tag descriptions and their Back control respond.

1. **Source** — Compared the new frame and type with Source Grid 128 at 1× and 2×. Verified both 128×128 stances and their 64×64 portrait crops pixel by pixel after correcting a trim overlap. The Lantern Frog faces left.
2. **Context** — Replayed seed 5 to Round 4 for Fire Bolt. Checked all five Zones, eight figures in Zone III and a separate eight-Tag example from seed 22. Offline Chromium matched the native and 2× views and two simulated landscape phone displays. Tested seven descriptions, Back, keyboard focus and portrait gating. Browser policy blocked direct local file navigation, so Chromium loaded the HTML contents in memory. Short Tag targets still need physical phone review.
3. **Files** — Rebuilt the extracted archive and verified all 48 hashes, including 30 PNG previews and seven source PNGs. Five sampled text and background pairs per palette reached at least 4.65:1. All nine repository asset checks passed. No gameplay or deployment changes.

### Environmental Standard

The designer selected [these four empty 680×540 fields](visual/README.md#environmental-standard) as the environmental standard alongside the eight official sprites. The [reference manifest](visual/approved/environments/SHA256SUMS) pins the following native exports byte for byte. This decision covers environmental reference use only. It excludes alternate versions and overlays.

| Selected field | Reviewed export |
| --- | --- |
| Riverside Plaza C4 | [03 v9](visual/batch-03-v9.sha256) · `01-C4-Empty-1x.png` |
| Windmill Hills H9 | [Windmill Hills 02](visual/windmill-hills-02.sha256) · `01-H9-Empty-1x.png` |
| Flooded Belfry F3 | [Battlefield Study 01](visual/battlefield-study-01.sha256) · `02-Flooded-Belfry-Empty-1x.png` |
| Sunken Kiln K3 | [Battlefield Study 01](visual/battlefield-study-01.sha256) · `03-Sunken-Kiln-Empty-1x.png` |

### Windmill Hills 02

The [archive hashes](visual/windmill-hills-02.sha256) identify H9 (01), H8 (02), H7 (03) and the four-field comparison (04). The eight official sprites remain the sole style reference.

1. **Artwork** — Reviewed seven whole-scene passes. The mill yard repeated the stone surfaces of the other fields. The clearing moves H2’s bright grain into the distance and connects the oak to the ground with its shadow. H9’s quieter earth separates the costumes more clearly than H7’s red soil or H8’s bright grass.
2. **Staging** — Inspected the three clearing variations at 1× and 2× with the original sprites. All 30 six- and eight-figure checks across the five Zones preserved every opaque sprite pixel. Dark boots can lose contrast in the oak’s shade. Phone and desktop previews are static simulations.
3. **Files** — Rebuilt 44 previews from the extracted archive, reopened 62 PNGs and verified all 78 hashes. The comparison uses C4, F3 and K3 unchanged. No integration or live playtest.

### Battlefield Study 01

The [archive hashes](visual/battlefield-study-01.sha256) identify H2 (01), F3 (02), K3 (03) and their comparison with unchanged Riverside Plaza C4 (04). The eight official sprites remain the sole style reference.

1. **Whole scenes** — Reviewed the complete fields at 1× and 2×. H2 connects all four sails, F3 gives the rear row more dry stone and K3 lifts the fire above the rear characters. All three use the same grid reconstruction as C4.
2. **Formations** — All 30 six- and eight-figure checks across five Zones preserved every opaque sprite pixel. The gold staff tip has less contrast against the mill and barley in H2. Checked static landscape frames at 1× and 2×. Live play and device checks await the playable rebuild.
3. **Exports** — Rebuilt 41 previews from the extracted archive, reopened 59 PNGs and verified all 78 hashes. C4 and the official sheet match their originals byte for byte.

### Riverside Plaza v9

The [archive hashes](visual/batch-03-v9.sha256) identify C4 (01), C2 (02), the original C (03), a side-by-side comparison (09) and waterfront details (10). C is the source composition for each edit. The eight official sprites remain the sole style reference.

1. **Whole scene** — C1 overemphasized the paving seams. C3 cropped the trunk and put the wall close to the rear row. The two retained revisions use the same reconstruction code as v8.
2. **Native and enlarged views** — C2 gives the figures quieter ground but softens the village. C4 brings the tree and arch closer to the sprites’ dark contours and warm highlights. Its stone seams are more pronounced than C’s. Inspected both with six and eight occupants in each Zone.
3. **Exports** — The original C and its party view match v8 byte for byte. All 30 formation checks passed across the three fields. Rebuilt 34 exports from the extracted archive, reopened 46 PNGs and verified 60 hashes. Static mock-ups only.

### Riverside Plaza v8

The [archive hashes](visual/batch-03-v8.sha256) identify C (01), B (02), D (03), the comparison (08, B through D from top to bottom), prompts, whole sources and reconstruction code.

1. **Whole scene** — Give the generator only the original eight as style reference. Describe the relationship between the river, architecture, tree, light and walkable plaza in a single brief. Reconstruct one opaque 680×540 field on one grid using the Quince Orchard sampling method. Every background pixel comes from a corresponding cell of that single source. No scenery overlays.
2. **Visual review** — A left too little clearance near the tree. B and C used identical revised prompts. D changed the view to the mill and willow. At 1× and 2× C had the clearest stone edges and strongest separation of the far bank from the characters. B was softer. The mill in D competes with the rear row in Zone I. Designer approval remains open.
3. **Formations and exports** — Visually checked the standing area and all 30 six- and eight-person Zone tests. Each eight-person test preserved all 34,132 opaque sprite pixels. Rebuilt 31 exports from the extracted package, reopened 43 PNGs and verified 57 hashes. Display checks were static simulations. No integration or publication.

### Riverside Plaza v7

The [archive hashes](visual/batch-03-v7.sha256) identify the proposed empty field (02 at 1×), the eight-character view (01) and the comparison (13, v6 above v7).

1. **Composition** — Held all nine source pieces and the positions of the three subjects fixed. Turned the wall around the planting bed and into the signal pier. Lowered the stone backing to separate the bronze reeds from the masonry. Crossed the hull with ripples and broke up its reflection.
2. **Formations** — Moved fallen petals clear of two standing spots in Zone II. Tested six and eight figures in each Zone. Only shade reaches the tested footing. Each eight-person formation preserved all 34,132 opaque character pixels.
3. **Files** — Verified the v6 control, rebuilt 31 PNG outputs from the extracted archive, reopened 49 PNGs and verified all 66 hashes. Display checks were static simulations. No integration or publication.

### Riverside Plaza v6

The [archive hashes](visual/batch-03-v6.sha256) identify the proposal (02 at 1×), review views and exploratory studies. Only trial 85 is proposed. The 90 trials include changes of position and scale as well as different props.

1. **Source** — Retained the tree, river, paving and four wall pieces byte for byte from v5. Checked the two new silhouettes beside the original eight at 1× and 2×. The bronze heron echoes the lantern on the ferry. The tree and lamp frame an open stretch of river.
2. **Layout** — Rejected the low flower borders after the front row appeared to stand in them. Check the outer Zones as well as the center in future studies. Tested six and eight characters independently in each of the five Zones. All 34,132 opaque pixels survived each eight-person test, with clear footing.
3. **Files** — Reopened 65 PNGs, rebuilt 29 exports from the extracted package and verified the hashes. Display checks were static simulations. No integration or deployment.

### Riverside Plaza v5

The [archive hashes](visual/batch-03-v5.sha256) identify the proposed bare stage (02 at 1×) and checks. Omitted only the bench and its shadows. All eight remaining scenery files match v4 byte for byte. The nine native scene views changed only inside the bench area. The crowded Zone III check retained all 34,132 opaque sprite pixels. Reopened 41 PNGs and reproduced all 25 outputs from the archive. Static checks only.

### Riverside Plaza v4

The [archive hashes](visual/batch-03-v4.sha256) identify the proposed bare stage (02 at 1×), its inputs and the review views. The [placement guidance](ASSETS.md#world-and-locations) applies to future environments.

1. **Source** — Compared the new props with the eight official sprites at 1× and 2×. Verified 30,072 source samples before outline calibration. The river, flagstones and four wall pieces match v3 byte for byte. Only the wooden bench with iron arms is proposed.
2. **Layout** — Separated the bench from the wall ivy and grouped it with the signal lamp. Checked a duel, opposing groups, five occupied Zones and six and eight figures in Zone III. The new props and their shadows clear Zone III and every tested figure. All 34,132 opaque sprite pixels remain visible in each eight-person arrangement.
3. **Files** — Reopened 43 PNGs and rebuilt all 26 outputs from the extracted archive with matching hashes. Static display checks cover 1688×780, 1920×1080 and 2532×1170. Live device checks await the playable rebuild. No integration or deployment.

### Riverside Plaza v3

The [review archive hashes](visual/batch-03-v3.sha256) identify the bare battlefield (02), placements, sources and checks. The side panel in the guided views contains the reference figures. It is reserved for future controls.

1. **Source** — Reproduced all twelve Section 02 pieces byte for byte. Extended the paving along mortar joints and the river along overlapping reflections. Inspected the joins, repeated stones and silhouettes at 1× and 2×. Moved the reeds clear of the alder and the mooring posts away from the central figures.
2. **Layout** — Checked the duel, opposing groups, all five Zones and six and eight characters in Zone III. All 34,132 opaque character pixels remained visible within the assigned Zones in each eight-person arrangement. View 07 keeps the original facing. The encounter views mirror opposing figures at display time.
3. **Files** — Reopened 48 PNGs and reproduced all 35 outputs from the extracted archive. Checked integer display simulations at 1688×780, 1920×1080 and 2532×1170. These are static placements. No device tests, gameplay integration or deployment.

### Riverside Section 02

[Review file hashes](visual/riverside-section-02.sha256) identify the study and reconstruction files. The designer flagged both surfaces in Section 01. Exclude those two surfaces from further work. The other pieces remain under review.

1. **Source** — Reconstructed the river and pavement separately from new drawings using the original eight as the sole visual input. Compared at 1× and 2×. Replaced the strong brick courses with irregular flagstones and used short horizontal reflections with a small shadow under the lily pads.
2. **Layout** — Checked the same four pairs, doorway and group of four. Verified that all 68,357 visible pixels of fixed scenery stayed unchanged. The two surface patches fit this crop. Tiling a larger area remains untested.
3. **Files** — Checked 246,619 source samples, all 34,132 opaque character pixels and exact integer enlargement. Reopened 44 PNGs and reproduced 31 outputs from the archive. Static landscape checks only. No integration or deployment.

### Riverside Section 01

[Review file hashes](visual/riverside-section-01.sha256) identify the study and its reconstruction files. The original character atlas was the sole visual input. No gameplay changes.

1. **Source** — Used the Quince Orchard tools to reconstruct 22 pieces separately. Inspected at 1× and 2×. Replaced the first paving with wider, quieter flagstones. Kept outlines off the continuous water and paving surfaces.
2. **Layout** — Placed all eight original characters in pairs at native size. Separated the lily from the tree, moved the ivy and checked the door beside Rowan. The water is softer than the foreground objects. The shop and tree extend beyond the crop. The materials sheet shows them whole.
3. **Files** — Checked 164,124 source samples before outline adjustment and all 34,132 opaque character pixels. Reopened 52 PNGs and reproduced all 39 outputs from the extracted archive. Checked exact integer scaling in static landscape simulations. No live device test, integration or deployment.

### Riverside Plaza v2

**Retired. Do not use.** The designer rejected the visual style and apparent pixel resolution. Exclude all three v2 drawings and their derivatives from future work. The original character and creature frames remain unchanged. The [submission hashes](visual/batch-03-v2.sha256) and checks below are historical records.

The review verified a 680×540 output and exact integer enlargement. Those checks missed the difference in detail scale. Reconstructing the full 1407×1118 drawing in one pass skipped the orchard study’s per-object sizing and contour calibration. The distant buildings and foliage broke into fine flecks while the broad paving had little definition beside the figures.

1. **Source** — Compared three fresh drawings at native size using the eight original sprites as the sole image input and the approved Quince Orchard material treatment. Selected the higher bank and quieter paving. Inspected the selected drawing at 2× and verified all 367,200 native samples.
2. **Layout** — Checked the duel, all five Zones at three depths and three Zone III groups. Six characters, the eight original characters and a mixed group of eight each fit at full scale with no sprite pixels hidden in these arrangements. The back row has the most detailed backdrop. The neutral 280×540 strip displays the references.
3. **Files** — Reopened all 39 PNGs after extraction, reproduced 22 review images and checked the 15 source stances. Verified integer display simulations at 1688×780, 1920×1080 and 2532×1170. No live device test, game integration or deployment.

### Environmental Study 01 v1

**Designer approved the environmental style direction.** Carry the material treatments, detail density and scale into the next battlefield study. Keep the [original eight](visual/source-grid-128/characters.png) as the sole visual reference. The [reviewed files](visual/environment-study-01.sha256) remain mock-ups. Individual pieces and the complete battlefield need separate approval for gameplay.

1. **Source** — Generated five fresh sheets using only the original atlas. Selected the cottage from C, tree and stall from D and eight smaller objects from E. Compared forms, edges, material highlights and proportions at 1× and 2×. Reconstructed the wall and spring again to remove disconnected pixels.
2. **Layout** — Paired all eleven objects with the unchanged eight on gray. Checked the doorway, awning, faces and overlapping props in two arrangements. Review the brightness of the cottage window and masonry beside Rowan. No stage or tile layout has been proposed.
3. **Files** — Reopened 32 PNGs after extraction. Verified 114,250 source samples and reproduced all 20 output images from the saved sources. Checked exact integer scaling including 1688×780, 1920×1080 and 2532×1170 simulations. No live devices, gameplay, integration or deployment.

### Riverside Plaza · Batch 03 v1

**Retired. Do not use.** The designer rejected the visual direction of all three backgrounds. Exclude the source art, compositions and derivatives from future work. The [submission hashes](visual/batch-03-v1.sha256) and original checks below are historical records only.

1. **Source** — Compared native and enlarged views against Source Grid 128. Corrected the mill hub in A and lightened the cedar planks in C. B gave the strongest outline contrast in the Rowan and Lantern Frog duel.
2. **Layout** — Tested all five 136×540 Zones at three depths. Six occupants fit in Zone III without overlap. The eight-occupant formation kept all faces visible and at least 86.5% of each sprite. These are static examples. The reference strip occupies the reserved 280×540 panel.
3. **Files** — Reopened all 43 PNGs after extraction. Verified three opaque 680×540 backgrounds, actor pixels, 960×540 layouts and exact integer scaling at 1688×780, 1920×1080 and 2532×1170. No game integration, live device testing or deployment.

## Historical Playtest Reviews · DO NOT USE Older Assets

The entries below describe retired artwork and earlier gameplay. Use the official sprites above for current decisions.

## Milestone 8 · Windmill Hills

Playtest review only. Ask the designer to assess the scale and style of the new map art and the two silhouettes before increasing the catalog.

1. **Native and enlarged drawings.** Examined the terrain, hats, faces, houses, each landmark and the furnace. Moved fringes away from the eyes and added banks below the orchard and mill. Differentiated duplicate pine cells and the town mill from the landmark mill. Checked that every cell in each walking and tile sheet is distinct with hard alpha. Compared Rowan, Mariner, Orchard and Twilight in their three poses, headshots and directional walk previews. Replaced the broad shoulder band with a smaller plate that leaves the hands visible.
2. **In play.** Inspected seed 3 at 1024×576, 667×375 and 320×680 in Chromium. Reworked map borders into continuous woods, differentiated the two streets and banks, and moved Town Menu into the control stack. Checked the five-occupant combat layout and the custom portrait and battle sprite at the Kiln. The new terrain and furnace are deliberately simpler than the painted Bellwater stage. Check whether that transition works in play.
3. **Release package.** Tested a fresh mobile viewport, town service, offline river crossing, Moon Orchard and a reload in the Kiln. A screenshot revealed the Belfry background overriding the furnace. Fixed the CSS ordering, inspected the corrected scene and added an offline rendered-image and portrait regression. Verified an exported desktop Journey in a separate narrow touch profile. Hardware performance and physical device installation remain untested.

## Milestone 6 Journey prototypes

The town and inventory are additional playtest art. The review sheet was sent to the designer. Final art approval remains open.

1. **Source.** Checked the sunset market at native size and 2×. Examined all sixteen inventory cells at 1× and 8× for silhouette, outline and contrast. The inventory test compares distinct drawings and checks hard transparency. The town keeps the fountain below the bridge and the party on the stone paving.
2. **In play.** Checked the market, Reward, two-Independent party and fusion losses on desktop and narrow phone. Compared Courier → Postmaster, Scarab → Geode Scarab and Gryphon → Ibis Gryphon on 1024×576, 844×390 and 320×680 screens. Increased phone control spacing. Kept every Skill text-only.
3. **Production.** Checked the compiled site in Chromium, including a touch Beacon, offline reload, Reward, town return and fusion. Rechecked each accepted form on deployment after reload. No launcher or battle sheet changed. Physical phone checks remain open.

## Milestone 5 encounter pilot

The designer approved using the new drawings for playtesting after quality checks. This approval covers the pilot only.

1. **Source and native sheets.** Reviewed the original drawings, native and enlarged stances, silhouette gaps, headshot crops and alignment with the existing cast. The eleven new poses occupy 78–128 pixels in width and 75–120 in height. Tests check hard alpha, a common bottom at row 125 and transparent spare cells.
2. **Gameplay and palettes.** Compared all 45 stance and portrait pairs at 64 and 32 pixels. Checked seed 133 with six combatants, three sharing Zone II, on Riverside Plaza, Windmill Hills, Ember Foundry and Bellwater Causeway. Inspected the 320 px portrait layout and landscape controls. Corrected the targeting corners and verified selection through the Zone numeral. Defeated Independents remain dimmed.
3. **Production and offline.** Checked the packaged sheets, offline Beacon replay, a subsequent Boss portrait and stance, the two-Independent party, region switching and save import. Chromium emulated phone sizes and touch. Physical-device and other browser checks remain open.

## Milestone 4.5 production conventions

- Use one expressive, still battle stance per appearance. The reference is Rowan and the Lantern Frog against Bellwater at dusk. Keep silhouettes, shadows and feet stable between commands. Use a short forward step for every Attack. Show the result at the target with a number or MISS and a small recoil on Damage. Keep projectiles, trails and bursts out of attacks. Animate movement, Defend and Defeat separately. Keep scenery still between commands. Omit animated glints, drifting petals and other ambient overlays. Reduced motion holds poses and suppresses effects.
- Use the [approved 512×288 landscape layout](ASSETS.md#native-pixel-canvases) and 128×128 battle frames at two source pixels per logical unit. Test the full right panel, all five Zones, phone safe areas and rotation. Verify the same square pixel scale across foreground and background.
- Use visible bounds for spacing. Stagger mixed sizes throughout each column and reposition before layering from back to front. Keep faces, identifying features and target indicators readable. Allow inspection of every occupant. Test six, seven and eight sprites together, including a full-size figure. These counts test readability and impose no mechanical limit.
- Compare head size at a fixed standing height, then compare heights at similar proportions. Measure crown to soles separately from the full silhouette including hair, clothing and accessories. Keep size and position cosmetic.
- Keep a creature ID, source rectangles for battle and portrait, preferred size, natural facing, availability and named cosmetic variants together. Shared appearances may appear on either side. Reserve Enemy-only and Independent-only entries where appropriate. Variants must keep identity across the scene, menus and reloads. Draw new silhouettes for anatomical changes. Test a small representative batch before scaling production.
- For player customization, use the same boot anchor and facing for each pose. Align body, clothing, hair, scarf and accessories to each pose before compositing. Match colors and visible details in the portrait. A missing action pose falls back to the assembled stance with an effect. No layer implies a Skill, equipment slot or other mechanic. Full customization is planned for Milestone 8.
- Keep portraits and rules labels separate from battle art. Reserve space for costs, ordered Tags, inspections and AP payer choices before ornament. Review keyboard focus, compact controls, long lists and touch access at every change.
- Keep Skill names, totals and Tags on their original backgrounds during inspection. Show tooltips on hover, focus and tap. Reserve the focus outline for keyboard navigation.

## Combat panel review · 0.4.18

1. Compared four native 64×64 windows on the existing Lantern Frog stance at 20, 32, 64 and 180 px. The window starting at (5, 50) keeps both eyes, flowers and the cream chin in frame. Riverbell uses the same window with its own palette.
2. Checked desktop, a 320 px phone and five occupants in one Zone. Separated the Acting and Target buttons from static AP. Limited hover feedback to the relevant label. Kept the condition count on one line so it clears the AP row.
3. Used seed 20, Build 1 on the packaged game with touch and motion enabled. Verified a ranged Attack draws moving sprites without an icon in flight. Checked the target picker and confirmed that the portrait and 37/165 Damage after Regenerate survived an offline reload.

## Field Journal playtest · 0.4.17

1. Checked atlas alpha, pose bounds and anchors against original Rowan and Lantern Frog, the two-wing Pip design and the interface icon sheet. Removed per-Skill icons.
2. Inspected deployment, the three drafts, targeting and Reactions at 512×288 and desktop and phone sizes. Adjusted long restriction labels and allowed a third row of ordered Tags. Tapping a portrait opens active Banes and Boons.
3. Checked the packaged Pages build offline, including palette changes, crowded formations, held poses and resumed choices. Designer review of the published playtest remains open.

## Earlier review records

These findings describe the previous layout and assets. Use the production conventions above for new work.

### Clarity pass · designer review

The initial native review found fuzzy stances and backgrounds, a full-body frog portrait, flat icons and unsuitable exploration samples. Follow the [headshot standard](ASSETS.md#headshot-standard). Keep the four other portrait sources and the object studies. Retain the approved 16×16 Boost Health, Move, Defend and Fire drawings.

The separate review sheets show all eight redrawn poses, three simpler stages, the frog headshot and its Riverbell palette, six-pip die, shaded Regenerate and a rock option for Bludgeoning. The new 32×32 walkers, merchant portrait and map compositions are studies. Compare the revised proportions with the previous pass before adopting them. Verify the approved set again in the packaged game before release.

### Native canvas review · 0.4.16

**Local review candidate.** Use the [native canvas standard](ASSETS.md#native-pixel-canvases). This earlier hold on publishing was lifted for the Field Journal playtest. The designer subsequently authorized Milestone 5.

1. **Source.** Compared the 16, 24 and 32 grids at the same display sizes. Use the approved 16×16 Boost Health, Move, Defend and Fire. The candidate also incorporates the revised Sound, Health, Bludgeoning, Piercing and Reduce Bane. Checked 35 cells at native and enlarged sizes. Converted eight battle poses and five portraits, including the two-wing stance shared by Pip and Dawn. Removed a one-pixel baseline shift by aligning after alpha cleanup.
2. **Gameplay.** Inspected the 1280 px desktop, 360 px phone and seed 175 crowded 320 px formation. Seed 10, Build 3 exercises all three scenes. Geometry tests check the stance footprint, square pixels, icon dimensions, steady poses and 3× phone rotation. The smallest crowded sprites lose detail. Use the occupant portraits for identification.
3. **Package.** Checked launcher masks, packaged art, independent portable startup, offline battlefield changes and reload in Chromium. Physical device installation remains unverified. The exploration, effect and shop studies stay outside the offline bundle.

### Milestone 4.5 playtest · 0.4.15

**Previous sample.** [Compare the three battlefields](GUIDE.md#compare-battlefields) with seed 10, Build 3. Scenery is a local visual preference. Every setting runs the same duel. The playtest retains the four creature bases, eight creature appearances and Rowan from the Bellwater sample. The [first setting minimums](ASSETS.md) are long-term targets.

1. **Source review.** Compare the 35 symbols at 16, 32 and 64 pixels, with and without color. Slashing and Piercing initially shared a diagonal shape. Piercing now points straight up. Distinguish Boost Stamina from Boost by its wing and Boost Attack from Piercing by its double chevron. Give Recover an open cross and Fortune a stem. The icon adds a cue to the printed Tags. Some related effects share a symbol. The sheet also contains reserve art.
2. **Gameplay review.** Use desktop, phone, short laptop and five-occupant cases. Old widths produced 23×16 boxes for the boot and flag. Remove those rules and check integer icon sizes. Keep the Battle Log beside commands on tall desktops. Use two columns for long lists on short laptops. Compare footing, silhouettes and the same controls across all three environments. Use the painted river and flowers for Bellwater.
3. **Packaged review.** Compare launcher exports with the original 48×48 Twin Flames master, including simulated rounded and circular masks. Check independent asset decoding, actual Skill icons, battlefield switching and reload with networking disabled in Playwright. Keep the review material out of the offline game bundle. Physical launcher behavior remains a device check.

### Bellwater sample · 0.4.13

The designer approved the desktop and phone mock-ups. Use the actual game for sizing. At 320px the party grid uses two columns, and inspecting a Combat Zone shows each occupant with a dedicated portrait. At 1280×720 long action lists take priority over a large command portrait. Each Use button displays its AP cost. The bridge, game state, inscriptions and controls remain separate.

- `src/creatures.ts` assigns an artwork ID by seed independently of the combat and generation random streams. The Bellwater Enemy remains a Lantern Frog. Its mossy appearance is Enemy-only. Riverbell and both bellcat palettes are shared. The two clockwork owl and two wisp palettes are exclusive to Independent Skills. Fixed examples retain their original identities. Names in generated drafts are nicknames.
- Register the pose cells and portrait in `src/pixels.ts` for extraction by `src/art.ts`. Record the family, availability, palette, footprint and facing in `src/creatures.ts`. Preview the same seed in the draft, on the bridge, in the target menu and after reload. Keep the source rectangle's proportions through attack and Defend. Only create textures for appearances used in play.
- Verify seed 36 (first draft) for a grounded Independent Skill, seed 133 for two, and the fixed seed 175 test for all five occupants. Check 320×680 at 1×, 390×844 at 3×, rotation and reduced motion. Physical-device comfort and other browser engines still need review. Revisit palette variety and encounter density before expanding to a large library.

## Milestone 3.5 record

### Production direction · 0.3.2

Use Option A’s classic side-on JRPG composition. At Bellwater, Rowan’s bright scarf and ivory hair stand out against deep water, the Lantern Frog carries a village belfry and Pip has gold wings. Keep the warm mill windows, purple dusk and wisteria. Reserve cinematic framing for banners.

- **Battlefield.** Keep scenery, actors and text separate. Draw in a 480×192 coordinate space on a 960×384 transparent canvas over the landscape. The five spans have equal width. Show ground actors side by side with Independent Skills above. Keep the acting pointer clear of the HUD. Tap a numbered zone after deployment to read its occupants.
- **Commands.** Use deep blue windows with gold corners, cream lettering, red meters and cyan AP diamonds. Show the ordered Tags on each Skill. Inspect the Skill name or any Tag by hover, keyboard focus or tap. Use a separate button to declare it. Preserve the separate Target menu, payer and Reaction choices. Compact the portrait for generated attacks and phones.
- **Regression checks.** Use seed 175 with all three Independent Skills in Zone III, then bring everyone together in IV. Check the middle plaque at 320×680 with reduced motion. With the solo draft from Zone I, check all eight attacks, Move and End turn at 1280×720 and 390×844. The formation test checks all 5,400 combinations of the current duelists and three optional Independent Skills. Revisit grouping for multiple enemies at Milestone 5.

### First pass · 0.3.0 to 0.3.1

| Scene | Finding and change | Check |
| --- | --- | --- |
| Eight Skills, seed 175, solo, Zone I | Move and End turn fell below a short laptop screen. The battlefield now holds its width. Long lists use three columns on wider displays. Brighter borders and Skill Totals distinguish available attacks. | At 1366×768 the control panel’s bottom moved from 966 to 730 CSS pixels. It fits at 1280×720 too. |
| Seed 175, all three fixed Independent Skills | The arrow on Target suggested a menu, yet each tap changed the target. A portrait list now shows self, ally or enemy, Combat Zone and distance. The gold pointer follows the acting fighter. | From Cog, targeting Glim takes two taps instead of four. Test all five occupants in one zone, change AP payer, then check the Reaction belongs to the target. |
| Phone combat | Closely spaced arrows made movement easy to mis-tap. Reserve room for both controls. Preserve the canvas proportions, animate the moth against the glowing throat and keep the pointer visible with reduced motion. | At 390×844 the generated movement buttons grew from 28×44 to 46×44 CSS pixels. At 320×680 the full party’s primary controls fit, with the log farther down. |

**Presentation conventions.** Use a bold serif for prominent desktop labels, the pixel face for compact controls and a plain face for rules and arithmetic. Keep gold for current focus and commitments, teal for available or selected options and coral for danger. Pair color with a label, position, icon or shape. Keep the choice, AP cost and acting unit together. Leave detailed arithmetic in the log and Skill sheets.

## Next playtest

1. **Read the turn with sound off.** On a phone, try a hit, miss, Defend and Critical. Can the player identify who acted, who paid and what changed without scrolling? Try a brief last-result line if the log is too far away. Listen separately for whether the current short synthesized cues distinguish these outcomes.
2. **Compare the draft.** Scout the frog and compare two parties on a narrow screen. The sticky confirmation helps, but reaching the frog still takes scrolling. Try a compact opponent summary if players miss it.
3. **Check crowded zones.** The airborne Independent Skills remain small. At Milestone 5, revisit grouping and targeting when multiple enemies can share a zone.

Chromium viewport checks covered 1280×720, 1366×768, 768×1024, 390×844 and 320×680. Playwright covered touch emulation, mouse, keyboard, targeting, offline play and replay. Physical-device comfort, other browser engines, screen reader use and listening quality remain unverified.

## Milestone 7 Flooded Belfry

1. **Source review.** Inspected the sheet, enlarged strides and original battle stage. Checked every cell for duplicates, blank cells and partial alpha. All 88 tile drawings and 12 walker frames are distinct within their sheets.
2. **In play.** Compared the 512×288 entry, 1024×576 combat, 844×390 relic and 320×680 phone views in Chromium. Lifted obscured object markers over Rowan, aligned planks across each bridge, reduced repetition in paving and let notices clear. Rechecked the entry and the route west from the wheel.
3. **Packaged build.** Reloaded offline, recovered the relic and took the lift, then imported a Watch and scouted it. Seed 16 puts the Objective, two allies and mist in Zone I. Combined the markers into one line above the Objective strip. Checked the revised deployment screen and the phone layout. Automated touch checks include a 2× phone.

Playtest art remains open for designer feedback. Physical phones and other browser engines still need review.

## Later presentation reviews

Review reward comparison and evolution feedback at Milestone 6, navigation and hazards at 7, world cohesion and customization at 8, accessibility and full-run pacing at 9, then animation, audio, performance and release polish at 10. Continue to fix usability problems between reviews.
