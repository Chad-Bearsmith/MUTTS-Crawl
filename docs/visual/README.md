# MUTTS Crawl visual standard

![Eight approved character designs in two rows](approved-eight.png)

The designer selected this sheet as the permanent visual reference for the entire game. Preserve the original PNG unchanged. Its 1774 × 887 raster and gray presentation background belong to the reference sheet. Production sprites have their own native frames.

SHA-256 `0a3e5b4255ee19c9282eb5b4d13ce447100fd0217f07d8cc8a727690538a88c2`

## What to carry forward

- **Characters and creatures** — Build distinctive silhouettes with dark plum contours, selective lighter interior edges, grouped shadows and restrained highlights. Use varied builds, ages and gestures. Match the reference's grounded three-quarter poses and roughly 3½–4 head proportions for adult human figures. Keep anatomy and points of contact convincing. The scarf, lantern, shield, crescent, goggles and hat show how one recognizable detail can carry an identity. Appearance grants no mechanics.
- **Portraits and walkers** — Carry the face, hair, expression, silhouette and key color blocks across views. Design each view on its own grid. Check face direction, hands, footwear, props and negative space at its smallest displayed size.
- **Landscapes and tiles** — Carry the same light direction, material distinctions and grouped pixel shapes into stone, vegetation, fabric, wood, water and metal. Give regions distinct palettes. Lower contrast behind the action so dark silhouettes remain legible. Check repeating edges and transitions.
- **Icons and interface** — Preserve the strong contour, clear planes and selective accents at 16 × 16. Simplify interior marks before compromising the silhouette. Keep Skill names and ordered Tags as text.

Follow the [asset review process](../ASSETS.md#native-pixel-canvases). Inspect native and enlarged art, desktop and phone mock-ups, and crowded formations. Get designer review of new assets before integrating them. Verify the packaged game separately.

## Approved layout

The [landscape standard](../ASSETS.md#native-pixel-canvases) uses 960×540 with integer scaling. The following measurements used the earlier 512×288 logical layout to evaluate sprite detail. Only the Twin Flames launcher survived the subsequent retirement of runtime artwork.

## Battle resolution study · mock-ups only

The sheet contains eight figures about 406–423 raster pixels tall. Measuring the spacing of high-contrast transitions separately on both axes gives a dominant repeat of roughly 4.0 raster pixels. That suggests about 101–105 drawn rows per figure. This is an estimate of the visual scale. The sheet has local irregularities and no exact shared pixel grid.

The study rendered each pose from the unchanged sheet, aligned the feet two 128-frame rows above the bottom, and held scale constant across 96, 128, 160, 192 and 256 square frames. The direct control samples the sheet at the displayed pixel count. The isolated browser mock-up used the Bellwater field, all five Combat Zones, and the game's crowd spacing. The review renderer approximates the gray backdrop for display. These are sampling studies, not finished native sprites.

| Chromium viewport | Device pixel ratio | 64-unit slot in CSS pixels | Approximate device pixels |
| --- | ---: | ---: | ---: |
| 512 × 288 | 1 | 64 | 64 |
| 1024 × 576 | 1 | 128 | 128 |
| 1366 × 768 | 1 | 170.7 | 171 |
| 320 × 680 | 2 | 55.4 | 111 |
| 390 × 844 | 3 | 67.5 | 202 |
| 844 × 390 | 3 | 86.7 | 260 |

Keep 128 × 128 as the working native standard, with a shared 64 × 64 logical slot. The 96 frame loses fine details. The 128 frame gives a clean 1:1 desktop rendering. Larger frames improve small trim on some dense displays but can cause uneven strokes at smaller sizes. Prioritize the face, silhouette, hands and signature prop when cleaning the native grid. In an eight-occupant Zone, layering limits readability regardless of frame size. Phone checks used browser emulation. No new frame standard or production art was adopted in this study.
