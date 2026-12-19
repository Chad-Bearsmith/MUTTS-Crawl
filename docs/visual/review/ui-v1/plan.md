# UI consistency review · v1

[Submission manifest](SHA256SUMS) · [Control checks](report.json) · [Viewport and input checks](devices.json)

Revisit the status strip and the other post-10b findings in isolated studies. Preserve the approved source files. No game changes or deployment.

- [x] Archive all three approved 10b masters and verify the submission.
- [x] Correct status geometry, compact labels, Party views, repeated rows, gallery access, record displays and input handling.
- [x] Inspect the corrected frames at native scale and enlarged. Repeat the browser checks after repairs.
- [x] Verify links and files. Prepare ten studies, 43 captures and three comparison sheets for designer review.
- [ ] Obtain designer approval before integration.

## Review points

- The status strip uses the eight logical pixel side inset. Keep wound status and Wealth visible together. Move the amount at risk above Party. Use W for Wealth when the full label cannot fit.
- Keep the current selection visible as rows change. Wrap names in Rest and shorten them on compact controls. Keep the actions for navigation, logging and finishing a scene separate from the list. Seven-member parties, extended lists and five-digit balances are examples for testing layout only.
- Travel and both dungeons open the detailed Party view. The travel study uses a sample build. The dungeon studies read the allied roster in the current scene. Neither study reveals Enemy builds.
- The 72 models are available in New Journey. The combat and field comparison studies cover seven palettes. The latter displays stills. The toolbar belongs only to the studies.

## Reproduce

Use the project development dependencies, Chromium and the original review exports. Set `REVIEWS` to the directory containing `Batch-04f-v4`, `Batch-08i-v3` and `Batch-09d-v2`. Run from this folder.

```sh
node build.cjs
node check.cjs
node devices.cjs
node export.cjs
node verify.cjs
(cd out && sha256sum --check --quiet SHA256SUMS)
```

The Chromium runs load exported HTML in memory offline. Mobile input and device pixel ratios are emulated. The checks do not establish behavior on physical devices, direct local file handling or integration with live Journeys.
