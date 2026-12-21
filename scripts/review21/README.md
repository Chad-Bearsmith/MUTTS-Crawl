# Build Review 21

Run from the project root with the project dependencies, Node 24 and Playwright Chromium. Set `CHROMIUM_PATH` if using a system Chromium. Outputs default to `../scratch/review21`, outside the production build.

```sh
node scripts/review21/record.mjs
node scripts/review21/audit.mjs
node scripts/review21/bundle.mjs maps
node scripts/review21/bundle.mjs
node scripts/review21/check.mjs
node scripts/review21/geometry.mjs
```

The recorder walks every reachable option in each staged turn using the game's decision and play functions. Its output contains the player purchases, public combat state, visible journal events and command links. The audit traverses the picker from each default selection, checking reachability, membership, final damage and the correspondence between a confirmation and its log. See [the review](../../docs/BUILD-REVIEW-21.md) for the seven examples and the limits of this study.

The maps build uses the current world and dungeon painters on reachable approach cells. It paints the lead appearance at the existing encounter site. The preview build supplies a fixed theme to the game's Frame and embeds the approved art used by those seven scenes, fonts, notices, map snapshots and compressed recording. The browser tests load the portable HTML as a document with no server. Check the PNGs in the output directory alongside the geometry results. Keep generated files out of the repository and release bundle.
