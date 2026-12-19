# Codex Plan · Playable Rebuild Phase 1

**Complete for the Windmill Hills pilot.** Walk a generated Journey from town into a fresh dungeon and back. Use the same geometry for movement, drawing, interaction and replay. These checks describe the isolated build before [the complete release](PLAYABLE-REBUILD.md).

- [x] Give each flooded passage an exclusive destination and verify the wheel, key, stairs and return path.
- [x] Refresh only defeated overworld Enemies on completion. Preserve surviving encounters, town residents and current Expedition progress.
- [x] Use 25 × 13 foot areas and four-way 8 px steps for arrows, WASD, touch and routed walks.
- [x] Render approved art at native resolution with depth ordering, water, wall ends, object states and a restored crossing.
- [x] Exercise generated layouts, saves, the packaged route and the separate public build.

## How to Play Locally

Use Node 24 and `npm run dev`. Open `/MUTTS-Crawl/rebuild/` on the Vite server. Choose New Journey → Start Journey → Leave Town. See the [guide](GUIDE.md#private-phase-1-build) for controls and packaging.

A Journey keeps its valley and generates a fresh Expedition on entry. The Sluice Wheel restores the only path into one treasure chamber per floor. The dry rooms contain the key, wheel and objective. Reaching the objective still requires meeting its conditions. The player must return safely to Train and Improve.

A clear replaces the defeated overworld encounters exactly once, even if the player saves before taking the lift. A retreat without a clear, a town visit, Rest or a reload never refreshes them. Reading a landmark story creates no record. The active save revision is `journey-v9`.

## Rendering and Sources

- The screen is 960 × 540 with a 680 × 540 view and 280 × 540 panel. Movement, collision, camera positions and layering use the feet of the native 128 × 128 figures. The compact frame uses the existing portrait helper and approved 64 × 64 crop.
- [Windmill Hills](../src/exploration/landscape.js) adapts the 07c v4 terrain, water profiles, markers and tree placement to generated geography. The [worker](../src/exploration/ground.worker.ts) draws 256 px sections in world coordinates. The client discards distant sections. No full-world bitmap is required.
- [Belfry](../src/exploration/belfry.js) and [Kiln](../src/exploration/kiln.js) adapt the approved Dungeon Water v1 drawings and procedures. Each uses a rolling 1536 × 1280 surface, whole-pixel reflection beyond the approved plate, native deck textures and separate foreground objects. The moonlit visit keeps the window visible. Piers cannot cut across a restored deck.
- The [master list](../src/exploration/masters.ts) references the existing approved files. The 07c v4 source was checked against the recorded hashes during porting. The panel uses the UI Revision 2 bitmap lettering and the existing regional palettes. No new designs, recolors or retired sprites were added.

## Verification

| Check | Evidence |
| --- | --- |
| `npm run check:routes` | Seeds 0–255, 768 valley configurations with zero, one or two additional entrances. All town departures and destinations passed. No later entrance overlapped another location. |
| Same sweep | 1,562 generated floors across ordinary Belfry, moonlit Belfry and Kiln. Before and after states tested with the initial Enemy footprints. 44,202 total approach checks include the expected inaccessible destinations. |
| `npm test` and `npm run check` | 222 tests passed and the TypeScript check passed. Separate JavaScript diagnostics also passed. Overlapping pixels matched at all eight starting locations and both bridges on seed 1. |
| `node scripts/journeys.mjs 12 4` | 48 overworld encounters across 12 replayed Journeys. |
| `node scripts/journeys.mjs 12 12 belfry` | 144 dungeon attempts, 28 clears, 37 Downtime Scenes, 22 Recovery uses and 55 Evolution decisions. Each final state matched a replay. These simulations exercise mechanics and routes, not balance. |
| `npm run build:rebuild` and `npm run test:rebuild` | Packaged Chromium checks covered first input, taps, movement, portrait blocking, Space, map edges on seeds 0, 1, 3 and 7, all three dungeon presentations, wheel, chest, clear, reload, lift, Training and save export/import. Some checkpoints load command histories created by walking the native grid. |
| `npm run build` and `npm run test:browser` | All 36 Chromium regression checks passed. The default output remains the static notice alone. |
| `node scripts/world-scale.mjs` | Reran the separate 64-map route study. The 384 × 256 target is still a study for Milestone 9. |

## Decisions to Revisit

The playable pilot uses one 60 × 38 region, two towns, four landmarks, four overworld encounter slots and two initial dungeons. For testing, clears two and four add separate eastern and southern approaches to the Kiln. Later entrances use a stronger opening encounter. Replacements use existing solo Elite or Boss packages according to the clear count. These thresholds, frequency and capacity are provisional for Milestone 9.

During verification, a second entrance overlapped Glassmakers’ Arch on some seeds. The revised southern approach has its own spur. The older simulation also assumed an Enemy could always be reached before turning the wheel. It now uses the same native navigation and wheel command as play.

This is an internal exploration build. The title, creation, combat, services, save selection, audio and offline packaging still need the rest of the rebuild. The Journey Menu, Bestiary, advanced combat decisions and outcomes remain subject to visual review. Phone checks used Chromium emulation. Real-device performance and long-session memory remain to be tested. Vite reports a large main bundle. No Pages release was made.
