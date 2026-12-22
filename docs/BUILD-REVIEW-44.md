# Build Review 44 · Save reliability and long Journeys

**Approved for playtest 0.8.28.** This release introduces direct Journey saves (`journey-v18`).

A Journey can keep going without a lifetime command or movement budget. Continue opens the character, party, world, current dungeon, encounter and outstanding decisions directly. Walking in circles no longer costs more storage or increases the work of restoring a Journey.

## What players should know

- A compatible v17 Journey from the current playtest converts on first Continue. This first open can still take time. Until conversion succeeds, the original remains available in Manage Saves. Opening the save list alone does not convert it.
- **For rollback to 0.8.27, export the original before its first Continue in the new version.** New exports are self-contained v18 files. Earlier releases cannot read them. Import creates a separate Journey. Earlier unsupported revisions remain available for export or deletion.
- Wait for **Saved Locally** before closing. The game normally keeps the current save and one previous committed state on the same device. A recovery message means that the previous state was used, so the most recent action may need repeating.
- A full device can still prevent saving. If there is only room for the current state, the game saves it alone and attempts to restore redundancy on a later write. If saving fails, **Menu → Export Journey** lets the player download the live state. Clearing site data or losing the device can erase both local copies. Keep a separate export for important Journeys.

## Evidence

| Check | Observed outcome |
|---|---|
| Former failure boundaries | Restored saves at 50,001 records and 500,001 travel or wait steps. Continued beyond the boundary and saved again. |
| Additional 8,500,162 steps on the same Journey | 600,004 movement commands, ten reloads along the way, zero retained lifetime commands. Returning to the same cell and facing produced a byte-identical export. |
| 168 comparison files | All matched the replayed state and the result of taking the next action. The sample includes 128 eight-visit and 16 sixteen-visit Journeys plus 24 pending combat, Training or Upgrade saves. |
| One continuous route, seed 2654435769, Build 2 | Reopened 200 times across 5,648 recorded actions and 91,924 movement and wait steps. Continued from each restored state and matched the uninterrupted final result. |
| Decisions | Checked Deployment, Reactions, Critical Success, resolution order, partially confirmed results, Death or Consequence, Downtime, Training, Improvement, Upgrades, Evolution, Rewards and Fusion. |
| Compatibility | Checked offer generators v2 through v13, historical rule transitions and local conversion beyond the manual replay budget. |
| Offline play | Checked the packaged game with desktop and landscape touch profiles. Exported after Continue, moved past step 500,001 and verified the new state after another offline reload. |

### File size and reading time

Medians across the 168 comparison files. Sizes are for one portable export, with decimal KB. Timings measure Node processing on a shared host and exclude storage access, page startup and rendering.

| Sample | Files | v17 size | v18 size | v17 replay | v18 read |
|---|---:|---:|---:|---:|---:|
| Eight visits | 128 | 65.6 KB | 92.2 KB | 4,531 ms | 4.0 ms |
| Sixteen visits | 16 | 138.6 KB | 94.5 KB | 9,527 ms | 4.2 ms |
| Combat | 8 | 2.5 KB | 142.7 KB | 648 ms | 7.5 ms |
| Training | 8 | 4.8 KB | 86.6 KB | 1,434 ms | 4.5 ms |
| Upgrade | 8 | 5.1 KB | 85.5 KB | 1,199 ms | 3.7 ms |

Short Journeys usually take more space in v18. Size follows the information still needed to play. On the continuous route, a Critical Success with 357 combat log entries produced the largest sampled file at 349,386 bytes. The final export was 75,236 bytes. A growing inventory or a long active battle can still increase storage use.

### Offline Continue

The packaged game opened real v17 records in disposable Chromium profiles with the network disabled. Timing starts when selecting a Journey and ends when the town's Market button appears. Each repeat uses a new offline page load. The last column is the median of three repeats.

| Town Journey | Profile | One-time conversion | Subsequent Continue |
|---|---|---:|---:|
| 8 visits · 2,557 recorded actions | Desktop | 8.94 s | 126 ms |
| 8 visits · 2,557 recorded actions | Landscape touch | 8.33 s | 204 ms |
| 16 visits · 5,648 recorded actions | Desktop | 24.64 s | 107 ms |
| 16 visits · 5,648 recorded actions | Landscape touch | 18.07 s | 142 ms |

**The overworld still takes time to draw.** At the same cell after one step and after 500,001 steps, the v18 exports were both 57,261 bytes. The screenshots were byte-identical for the short and long paths on each profile. I repeated the overworld checks after the other suites finished. The table shows median time from selecting the save until the map controls were enabled, including map preparation and rendering.

| Previous movement | Desktop | Landscape touch |
|---|---:|---:|
| 1 step | 3.53 s | 2.22 s |
| 500,001 steps | 2.26 s | 1.98 s |

These samples show that even a short Journey can take seconds to render. The original concurrent run ranged from 3.13 to 6.89 seconds. Three repeats under variable load cannot establish a precise speed difference between the two paths. The town results above were collected in the original run.

The desktop viewport was 1100 × 650. The emulated landscape phone used 854 × 390 at 2× device pixel density. Each export from the interface was decoded and compared with the expected game state.

## Reliability and format

- The playable client writes direct state. It retains the encounter log, random generator states, active choices, unread confirmations, exploration progress, equipment, rewards and generated entities. The lifetime input list and historical migration markers stay out of the export. Legal combat options are rebuilt on open.
- Walking and waiting save the current position, facing, message and active floor directly when the exact preceding state is committed. This keeps patrol positions and the floor clock current. Any failed write or change outside movement forces the next write to capture the complete state. There is no chain of movement commands to apply. The first 800 ms patrol interval now begins when the map becomes playable. A slow draw could previously consume that interval and leave an Enemy out of reach just after Continue.
- The two local states alternate in IndexedDB. The write checks the expected revision and commits updates together. A stale tab cannot silently overwrite the newer Journey. Deleting a Journey removes its recovery data as well. A v17 conversion validates the new state before replacing the old one.
- External files have a 32,000,000-byte import safeguard. Manual v17 imports also have a replay budget of 500,000 commands and 8,000,000 travel or wait steps. Local play, local Continue and conversion of existing local v17 Journeys have no such budgets.
- A checksum detects accidental changes. The reader checks format, generator, structures, references and key game invariants. A direct save cannot prove every past action was legal. It is an offline save and offers no protection against a deliberate editor.
- The game still supports replay for conversion and development tests. Future releases that change the saved state shape will need an explicit compatibility decision.

## Reproduce

Use Node 24, the project dependencies and a local Chromium executable in `CHROMIUM_PATH`. Use the Review 43 fixtures from baseline `11fedac`, including `limit.json`. The historical failure checks in `scripts/review43` describe that baseline.

```sh
npm run check
npm test
npm run build
npm run test:browser -- --workers=2
npm run test:playable
out=.artifacts/review43/results
node scripts/review44/corpus.mjs "$out"
node scripts/review44/passage.mjs "$out/0-treasure.long"
node scripts/review44/client.mjs "$out"
node scripts/review44/client.mjs "$out" short limit
```

The type check and production build passed. All 407 game tests and all 91 browser tests passed. The packaged playthrough covered travel across eight regions, both dungeons, combat, Training, offline play, touch, export and import. The build retained a JavaScript chunk-size advisory.

The first full browser run caught a timing problem while approaching a four-Enemy patrol in the seed 23 fixture. Its initial state matched the original. Two idle ticks moved the patrol out of reach. The final run passed that encounter after the first-interval fix. A separate seed 32 test confirmed that idle ticks still update the saved clock and patrol positions.

Recovery tests interrupted conversion and normal autosave, simulated insufficient space, removed the active listing, damaged or removed the active state, and opened the same Journey in two windows. They checked that the original or previous state remained usable, the next save was correct, and deleting a Journey removed its recovery data.

Physical phone storage pressure, OS-level eviction and power loss were not tested. Browser tests use disposable profiles, simulated transaction failures and an emulated touch viewport. The two device-local states cannot recover from deletion of all site data.
