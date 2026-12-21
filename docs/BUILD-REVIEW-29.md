# Build Review 29 · Overworld Generation & Exploration

> Historical comparison. The current review commands now produce [29b](BUILD-REVIEW-29b.md), with two starting dungeons per region and new geography. The following describes the first study.

**Recommendation for review** — Keep the 384 × 256 map and start with two dungeons per region. This gives each region both approved dungeon themes, keeps the longest approaches shorter and leaves room to place new entrances during play. Review the frequency of new entrances in full Journeys before fixing it for production.

The study runs separately from playtest 0.8.16. The standard build still uses the 60 × 38 valley. No asset, combat rule, encounter threshold or release version changed. The study uses the approved valley terrain, tree atlas, location drawings, town and service scenes, dungeon kits, battlefield art, cast and music. All eight districts reuse the current art. The trial names, repeated stories, destination counts and placement pattern remain provisional.

## Two ways to try it

- **Field study** — Open the standalone HTML in a current browser in landscape. It starts at Bellwater on seed 17. Walk using the arrows, WASD or a tap. Press M or tap World Map to view the entire world. Select a point to jump to the nearest town. Cycle the dungeon count to compare one, two and four on the same terrain. Next Seed changes the world. This is a walking comparison without combat, services or saves. Town jumps and density controls exist only in the study.
- **Full Journey** — Use the review build below. Begin a Journey and leave town. All movement, encounters, services, expeditions, progression and saves use the game interface. The scrollable area is one continuous world. The minimap follows the player. Map shows the whole world and lists the current region's destinations. No visits are tracked. The review uses its own IndexedDB database and save revision. Keep this build on a separate origin from any other local playtest to isolate the service worker.

## What the walks showed

The [route study](../scripts/review29/measure.mjs) used seeds 0–31 at each density. Each seed keeps the same towns, roads, waterways, woods, landmarks and Enemy slots. The routes use the actual 8-pixel movement grid, the 25 × 13 foot area, solid object bases, bridge edges and interaction distance. All 96 map states connected every destination and every town exit. The flood checks covered 15,616 destination instances and 376,035 road tile centers. All 32 world layouts were distinct and reproducible. The eight contiguous regions varied from 9,826 to 14,443 tiles.

Each row includes 512 departures. Times are shortest four-way routes to interaction range at 360 native pixels per second. No time for reading, fighting, searching or backtracking is included.

| Entrances per region | Whole world | Median to nearest dungeon | 90th percentile | Longest |
| --- | ---: | ---: | ---: | ---: |
| 1 | 8 | 11.04 s | 15.44 s | 17.93 s |
| 2 | 16 | 10.00 s | 11.18 s | 13.13 s |
| 4 | 32 | 6.56 s | 7.42 s | 8.33 s |

At two entrances, the median trip to a different town took 14.07 seconds. The nearest visible Enemy took 3.09 seconds to reach and the nearest landmark took 4.22 seconds. The first opportunity to interact with any other destination came after a median 3.04 seconds. A trip from the starting exit to the farthest reachable point took a median 102.51 seconds. These are independent nearest destinations. They do not describe a player's chosen route.

**Design limits** — The world is large enough to make individual routes matter. The four parallel rivers and repeated road loops make the regional structure easy to recognize from the map. Vary the shapes of waterways and the routes linking settlements before final regional art. Test whether players can orient themselves without jumping to a town. The existing visual repetition makes this hard to judge. The measurements do not establish how much travel feels enjoyable.

## Regeneration and persistence

The test layout starts each region with two towns, four landmarks, twelve visible, avoidable Enemy sites and two dungeon entrances. The review keeps one new entrance every two completions, extending the pilot cadence to two shuffled waves of eight. Each wave adds one entrance per region. After 32 completions there are 32 dungeons. Returning to an established entrance still generates a new Expedition. Defeated overworld encounters refill at their existing sites. Each slot keeps its original package, opponents and location until defeated. Completion at capacity still refreshes defeated encounters.

- Journey 13 walked 9,067 native steps through all eight regions and home. Its command save was 11,761 bytes and replayed successfully. Approaching a landmark added no visit record.
- Journey 17 tested fleeing, defeating Enemy 68, leaving a dungeon unfinished, clearing both dungeon types and reloading before both Town Lifts. The first victory replaced the cleared encounter once. The second produced an extra entrance. The test entered it, retreated and verified the completion count. A surviving encounter retained its contract.
- A separate [refill simulation](../scripts/review29/journey.mjs) used eight seeds and nine fixed power bands from 100 to 300 BP. Across 576 simulated completions, 6,912 replacements included 1,015 groups and 761 specialists. All twelve solo package labels appeared. Every replacement respected the budget, group and specialist rules. Surviving slots were unchanged. This tests the replacement function with controlled Builds. It does not model the player earning those Builds.
- The [placement check](../scripts/review29/placement.mjs) covered seeds 0–159 at capacity. It checks both waves, all rosters, road centers and dry Enemy footprints. Early runs put Enemies in mill and ferry channels on seeds 0 and 5. A flooded ruin covered part of a road on seed 14. On seeds 54 and 79 an outlying spur could push a late entrance into an adjacent region. The final placement pass checks wider clearances, shoreline limits and the region of each new entrance.

## Rendering and performance

A worker paints 256 × 256 chunks near the camera. Terrain, shores and collisions share world coordinates. A full native bitmap for this world would take 1.5 GiB. The 6,291,456 movement positions require 6 MiB per byte grid. The study reuses static geography between refills, keeps only the current full map in the travel cache, shares identical sprite decodes and caches the chart separately. Tap routing stores return directions in one byte per cell and uses two search frontiers.

The [browser check](../scripts/review29/browser.mjs) loaded a legal Journey 13 save near a border, walked from Windmill Hills into Reedwater, opened the map, went offline and resumed in the same region. The desktop test used the keyboard. The phone test used a sustained touch in Chromium at 844 × 390 CSS pixels and 3× device density. The game used exact 1× and 2× native frames.

| Isolated run | Desktop | Emulated phone |
| --- | ---: | ---: |
| Select save to first map frame | 1.46 s | 0.68 s |
| Measured travel | 361 px/s | 358 px/s |
| 95th percentile frame interval | 16.8 ms | 16.8 ms |
| Sampled JS heap | 34 MiB | 37 MiB |

These short runs used a shared host. Cache warmth and scheduling differ. With the other test suites running concurrently, movement fell to 285 and 275 px/s respectively. JS heap excludes graphics, audio, worker memory and other browser allocations. Measure on a physical phone and with final regional art before committing to a memory budget or claiming sustained frame rates.

## Reproduction

The original comparison predates the approved map. Use the [29b reproduction steps](BUILD-REVIEW-29b.md#reproduce) for the current world.

Standard regression checks include type checking, 330 tests, the release build, 81 browser tests and desktop and phone playable checks. The first concurrent browser run timed out reopening the four-Enemy prompt in groups.spec.ts. The full rerun passed without changing that test.
