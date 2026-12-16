# MUTTS Crawl Visual Standard

![The eight official battle sprites at native resolution](source-grid-128/characters.png)

**The eight Source Grid 128 sprites are the official style and quality baseline for every visual asset in MUTTS Crawl.** Use this exact reconstruction for comparisons, including new regions, settings, palettes and variants. The designer approved the sprites as references. Keep them in documentation and obtain separate approval before integrating artwork.

**DO NOT USE older assets.** The [retirement record](retired-do-not-use/README.md) supersedes all earlier art approvals.

Use the [approved 48×48 Full Title master](approved/launcher-01/B-Full-Title.png) for both PWA install exports. Preserve the reviewed 192×192 file and use nearest-neighbor sampling at pixel centers for 512×512. [Launcher approval](../VISUAL-REVIEW.md#launcher-study-01)

Use [01 · Golden M](approved/favicon-01/01-Golden-M.png) for the 16×16 browser favicon. Keep `public/favicon.png` identical to this native drawing. [Favicon approval](../VISUAL-REVIEW.md#favicon-study-01)

## Reference Files

- [Native sheet](source-grid-128/characters.png) and [individual frames](source-grid-128/frames/) — Four columns by two rows. Each 128×128 frame has a ground anchor at (64, 126). The eight figures are 100–105 pixels tall. Use this range to judge comparable human figures while allowing different silhouettes and creature sizes.
- [Frame measurements](source-grid-128/characters.json) — Cell positions, visible bounds and anchor. Compare complete cells at 1× and the same integer enlargement, with transparent margins intact.
- Preserve the eyes, mouths, costume details and individual expressions in these exact native frames. Always start comparisons from the approved frames.
- [Sampling record](source-grid-128/source-map.json) — Each entry records the original grid boundaries X and Y. Each proof pair indexes one opaque frame pixel and its source pixel in row-major order, starting at zero. The frame width is 128 and the illustration width is 1774.

## Applying the Standard

| Asset | What to compare with the eight sprites |
| --- | --- |
| Players, NPCs, Enemies and Independent Skills | Grounded poses, distinctive silhouettes, dark plum contours, grouped shadows and restrained highlights. Use roughly 3½–4 heads for comparable human proportions. Check hands, feet, prop contact and readable expressions. |
| Portraits and map characters | Carry the face, hair, posture and identifying color blocks across views. Compose each drawing on its own grid. Retain a recognizable detail like Rowan’s scarf or the lantern bearer’s braid. |
| Tiles, props, towns, dungeons, locations and battlefields | Match the light direction, material edges and contrast of the figures. Give regions distinct palettes. Place the reference sprites over scenes during review to check scale and visibility, especially in crowded Zones. |
| Interface, icons and launcher art | Use clear contours, readable planes and selective accents at native size. Keep Skill names and ordered Tags as text. Keep the Full Title launcher separate from the tab favicon. |
| Animation and effects | Keep pixel density, silhouette and anchors stable across frames. Check that movement and highlights leave expressions, targets and controls readable. |

Use the [native canvas for each asset type](../ASSETS.md#native-pixel-canvases). Include the official sprites alongside each batch during review. Record source and enlarged inspection, gameplay-size comparisons, and package checks separately in the [review log](../VISUAL-REVIEW.md). Mark untested stages explicitly.
