# UI consistency review · v2

[Review manifest](SHA256SUMS) · [Pixel checks](pixels.json) · [Controls](report.json) · [Viewports and touch](devices.json)

**Approved.** Use this revision as the layout reference for the playable rebuild. Keep the review fixtures and comparison sheets outside gameplay and Pages.

- [x] Align the leather and the status bars in the 140 × 270 logical panel. Reserve columns 7 and 132 for the inner edges. Draw the 124 × 14 strip from column 8 through 131. Set the label or diamond at column 12, right-align the value to the boundary at 128 and draw the text three rows below the top of the strip.
- [x] Use the same positions for wound states, Wealth, deployment, combat roles and AP. Keep the existing combat diamonds. Wrap two-line names within the card so the status row and portrait stay in place.
- [x] Review surrounding controls. Align service headers, map frames, navigation controls, selected target borders and dividers. Keep each directional control's shadow inside its touch area.
- [x] Inspect all seven palettes at native size and enlarged. Verify actual pixels, control bounds, keyboard focus, touch paths, integer scaling, exported screenshots and links.
- [x] Record designer approval of UI Revision 2. Integration is pending the playable rebuild.

## Reproduce

Use the [v1 instructions](../ui-v1/plan.md#reproduce) to recreate the input studies if needed. The v2 builder verifies each input HTML against its v1 digest. Use the project development dependencies and Chromium. Run the following commands from this directory.

```sh
node build.cjs
node check.cjs
node devices.cjs
node pixels.cjs
node export.cjs
node verify.cjs
(cd out && sha256sum --check --quiet SHA256SUMS)
```

The comparison sheet places v1 on the left and v2 on the right. All other sheets show v2. Chromium loaded the files offline from memory. Mobile input and device sizes were simulated. These tests do not cover physical devices, local file handling or a playable build.
