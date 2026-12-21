# Build Review 29b · Regional geography and route variety

**Approved for playtest 0.8.17.** New Journeys use a continuous 384 × 256 world with eight regions. Each starts with two towns, two dungeons (one of each approved theme), four landmarks and twelve avoidable Enemy sites. The regions reuse approved scenery and provisional names. This release changes geography and routes only.

## Try it

Choose New Journey on the [live playtest](https://chad-bearsmith.github.io/MUTTS-Crawl/), leave Bellwater and open Map to see the world. Existing Journeys keep their original valley.

For the standalone study, open the generated HTML in a landscape browser. Walk with arrows, WASD or a tap. Press M or use World Map to see all eight regions. Tap a point on the chart to jump to the nearest town. Next Town visits the next settlement. Next Crossing places the player at a bridge approach. If a seed has no bridge the button visits dungeons instead. Next Seed changes geography. The comparison starts at Bellwater on seed 17. Only the study offers jumps. It has no combat, services or persistence.

The release uses the current `journey-v17` format. Generator `crawl-64-v5` assigns regional geography at creation. All other accepted generators retain the valley, its site indices, town residents, stock seeds and encounter draws. The map is derived from the generator and seed on every replay. The isolated `journey-v29b-study` trial saves are excluded.

## Layout

- [Watersheds](../src/world/watershed.ts) assign connected regions around staggered centers. A seed chooses the bends, outlets, branches and lakes. Some rivers split near their mouths. Others start at a lake or end inland. Walkers, terrain and bank details sample one continuous depth field.
- [Roads](../src/world/routes.ts) start from locations. The search favors clearings and broad turns. It joins sites using short connections and adds alternatives where the existing detour is long. Timber bridges span suitable narrow reaches. A second distance check uses only crossings the roads actually built.
- [Encounters](../src/world/atlas.ts) require a dry path to the finished road network. The generator reserves the path before placing trees. All future entrances have space reserved from the start. The two waves still add one entrance per region per wave, one new entrance worldwide every two completions until 32.
- In an early pass, seed 2 had a 24-second dungeon approach because an unused bridge counted toward town placement. Seed 19 had a dry but isolated Enemy on an island. Both are covered by the revised checks.

## Matched comparison

The [first review](BUILD-REVIEW-29.md) is the baseline. Both measurements use worlds 0–31 with two starting dungeons per region. Each travel series starts at all 512 town exits. Times use the shortest reachable four-way route to interaction range, the 8-pixel movement grid, the 25 × 13 footprint and 360 native pixels per second. Fighting, exploration decisions and other stops add time.

| Measure | 29 | 29b |
| --- | ---: | ---: |
| Longest straight road per map, median | 178 tiles | 69 tiles |
| Straight runs of 40 or more tiles, median | 40 | 20 |
| Road loops enclosing at least 100 tiles, median | 30 | 28 |
| Visible water overlap, median | 18.97% | 5.18% |
| Road overlap, median | 5.36% | 2.70% |
| Nearest dungeon, median | 10.00 s | 8.82 s |
| Nearest dungeon, 90th percentile | 11.18 s | 10.69 s |
| Nearest dungeon, maximum | 13.13 s | 13.02 s |
| Nearest other town, median | 14.07 s | 12.67 s |
| Nearest visible Enemy, median | 3.09 s | 3.62 s |
| Nearest landmark, median | 4.22 s | 8.42 s |
| Farthest point from the starting exit, median | 102.51 s | 95.04 s |

Overlap is the percentage of tile positions shared by two consecutive maps out of all positions occupied by that feature in either map. Roads cover the water at crossings on the chart. The road test counts continuous horizontal or vertical runs through junctions. Loop counts exclude tiny gaps near forks. These are measures of map structure. The six visual comparisons use seeds 17, 0, 1, 2, 3 and 13.

**Follow-up** — Check the most remote routes in a longer playtest. The longest trip to the nearest landmark took 31 seconds. One trip from the first town to a far corner took 157.49 seconds. The art and town designs still repeat across regions.

## Verification

- 32 reproducible, distinct starts and 256 connected regions. The two-entrance configuration passed 5,120 destination checks. The one-entrance historical control and four-entrance capacity case brought the total to 15,616 destination instances and 414,912 road centers. The controls are test cases only.
- The capacity flood on worlds 0–159 reached all 28,160 destination instances and checked all 1,218 bridges in 8-pixel increments. Each district kept both initial doors and exactly one additional entrance per wave.
- Seed 13 walked 9,822 steps through all eight regions and home. Its 31,690-byte command save replayed. Seed 17 exercised fleeing, withdrawing, clearing both themes, reloading before each lift and entering the new dungeon. The separate 576-completion simulation checked 6,912 Enemy replacements and the stability of survivors.
- The offline walking file passed keyboard and touch checks. The full browser test imported a real seed 13 Journey, crossed into Westering, inspected the map, went offline and resumed. Desktop and emulated 844 × 390 phone at 3× pixel density kept exact 1× and 2× frames. Short crossing tests measured 360 and 357 native pixels per second with a 16.8 ms 95th-percentile frame interval on each. Physical phone performance remains unverified.
- Release checks covered type checking, the 330 existing Node tests, two new regional tests, 81 browser cases and the playable desktop and emulated phone routes. Alternating a regional save and a valley save on seed 13 preserved the map, markets and purchases. Seed 17 checked both dungeon themes and the two waves of entrances. The release walk crossed into Westering and resumed offline on desktop and emulated phone.

## Reproduce

Use Node 24 and the repository dependencies. The browser scripts accept CHROMIUM_PATH.

```sh
npm run check
npm test
npm run build
npm run test:browser
npm run test:playable
node scripts/review29/routes.mjs 32
node scripts/review29/measure.mjs 32
node scripts/review29/placement.mjs 160
node scripts/review29/pack.mjs
node scripts/review29/field-test.mjs
npm run preview
```
