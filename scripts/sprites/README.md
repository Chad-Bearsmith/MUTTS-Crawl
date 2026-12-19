# Direct Sheet D

Offline study tools for [complete human characters](../../docs/visual/README.md#character-sprite-workflow). The game has no dependency on these tools. Native Assembly and its recolor code are retired.

Run from the repository root with Node 24 and `pngjs@7.0.0`. If needed, install it locally with `npm install --prefix scripts/sprites --no-save --no-package-lock --ignore-scripts pngjs@7.0.0`. Start with a fresh study directory and its transparent `sheet.png`. Each command creates a new output directory and refuses to overwrite an existing one.

```sh
node scripts/sprites/import.cjs .artifacts/study/sheet.png .artifacts/study/raw
node scripts/sprites/ink.cjs .artifacts/study/raw .artifacts/study/frames
```

The reviewed generator returned 1774×887. Use one grounded human per cell, separated by transparent margins, with at least two source pixels per native step. The importer estimates the feet and grid, selects individual source colors, records their locations in `raw/map.json` and sets binary transparency. The Sheet D finishing pass calibrates dark ink against the original eight. It preserves the alpha mask. Use this once on new imports only.

For a regression check, use `sources/d.png` from the Direct-Sprites study archive. Compare the resulting eight PNGs, `atlas.png` and `ink.json` to the [cast-d hashes](../../docs/visual/direct-sheet-d.sha256). The manifest refers to the archive's original files. These repository scripts retain only the Sheet D path. Rerunning a generation prompt produces a different drawing.

## Palette pilot · 06b

[06b v4](../../docs/VISUAL-REVIEW.md#batch-06b-v4) and [a second sample](../../docs/VISUAL-REVIEW.md#batch-06b-v5) are closed studies. [Recolors are optional exceptions](../../docs/VISUAL-REVIEW.md#batch-06b-decision). Skip this workflow for standard production. None of the study palettes is approved for integration. This offline tool uses the same Node and pngjs versions as the reconstruction tools. It accepts finished sprites. Never rerun import or ink on an approved frame.

1. Copy the approved 128×128 frame and direct portrait into an isolated study as `inputs/<key>-file.png` and `inputs/<key>-headshot.png`. Verify the approval hashes and record the original anchor, lift and portrait origin.
2. Trace materials on a separate, opaque 128×128 PNG at `masks/<key>.png`. Use black for protected pixels and one flat RGB code per material. Check the overlay at native size and enlarged. Protect the outline, face details, readable marks and adjacent trim. A shared source color alone never selects a pixel.
3. In `palettes.json`, record the key, SHA-256 hashes of the source, portrait and mask, portrait origin and options. Each option has an ID, name and material dictionary. Map each six-digit mask code to ordered sRGB swatches from dark to light. Use the 06b v4 review package as a template.
4. Before exporting, write `landmarks` from the drawing independently of the mask. Group native `[x, y, "rrggbb"]` checks by feature, including both sides of ambiguous borders, dark folds, contact points, highlights and protected marks. Include every material and `000000`. Count from (0, 0) at top left.
   - Record `regions` alongside the landmarks. Trace whole features on the source, including the far side of a fold, both eyes, shadows and any part hidden behind hardware. Separately mark the adjacent details which must retain their original colors. Each mask code needs coverage. Never generate expectations from the edited mask.
   - Give each area a name and a value like `["36f7cb", 76, "89-91,93 90 . 92-93"]`. The first row covers x=89 through 91 and x=93 at y=76. Each space starts another row. A dot skips a row. Use inclusive coordinates inside the opaque drawing. Areas must be disjoint. The export checks every listed pixel even if the mask hash has been updated.
5. Run `--inspect` first. Inspect the isolated source colors of every layer, including the protected complement. Compare both palettes at 1× and enlarged against the original. Fix the map at the source, update its hash and rerun. Never recolor a recolor or fill flagged pixels automatically.
6. Inspect flagged pixels and their surroundings. Record only verified intentional findings as exact strings grouped under specific reasons in `reviewed`. Use an empty object when there are none. New or stale findings block export. If a previous decision conflicts with the drawing, recheck the underlying feature before revising the expectations.
   - Look for isolated pixels, enclosed gaps, unchanged mapped colors and new boundaries across similar neighbors, including diagonals. The boundary check uses original OKLab distance below 0.036 and an increase above 0.033 in either option.
   - Check source colors across gaps. The tool flags adjacent pixels with at least three similar neighbors within 12 pixels when two thirds of the matches belong to one different material. For near-neutral shades, it separately flags individual pixels with four or more matches for another material and the same two-thirds majority within 16 pixels. This check uses OKLab lightness of at least 0.28, chroma up to 0.03 and lightness difference below 0.09. Check dark colors and intermediate shades by eye.
   - In the second sample, a separate overlay of the darkest mapped colors revealed ink on wing markings, inside folds and around hardware. Compare the dark pixels with the original and both options. Keep genuine material shadows such as the leather inside the Scarab clasp. A brightness cutoff alone cannot distinguish them from ink.
   - Review each disconnected area of 2–16 pixels, counting diagonal connections. Examine both ends of thin strips, the gaps behind hardware and adjacent protected details. The review binds the material and all coordinates of each piece. The `-gray.png` and `-patches.png` strips show the original, a highlighted copy and each option. A highlighted pixel requires a decision. Leave intentionally different materials separate.
7. Run the normal export. The compiler starts every option from its original and varies color at the source pixel’s OKLab lightness. It reduces chroma to fit sRGB. A wrong hash, unrecognized region, nonbinary source alpha, touched silhouette edge or mismatched original portrait fails the run.
8. Check the reopened exports pixel by pixel. Require unchanged alpha, zero changes outside the mask and exact portrait crops. Inspect missed pixels, feature boundaries, shadows and saturated highlights on light and dark grounds. Compare all options on the four battlefields at integer scale. Submit the method and each proposed palette for separate approval.

```sh
node --test --test-isolation=none scripts/sprites/palette.test.cjs
node scripts/sprites/palette.cjs .artifacts/palette-06b-v4/Batch-06b-v4/source .artifacts/palette-inspection --inspect
node scripts/sprites/palette.cjs .artifacts/palette-06b-v4/Batch-06b-v4/source .artifacts/palette-check
```

The study path is an example using the extracted review package. Use a fresh output directory. The pilot thresholds in the audit describe this submission and remain subject to review.
