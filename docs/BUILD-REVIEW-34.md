# Build Review 34 · Dungeon Generation & Exploration

**Review only · 0.8.21 · b516b03**
The live game and save rules are unchanged. This study uses the approved Flooded Belfry, Moonlit Belfry and Sunken Kiln assets, the current interface and the existing roster. All design alternatives are isolated.

## Recommendation

Keep the one to three floors, required solo guardians, three Downtime Scenes, optional fights, exclusive treasure passages and themed Environmental Zones. **Make the final objectives distinct.** Give the player a reason to remember what they came for. On the last floor, require the wheel for the Bell, the key for the Relic and the guardian alone for the Seal. Keep a guardian at all three and keep keys on earlier locked stairs. Remove an unused key and its Journal prompt together.

Two interface corrections are ready for review. Keep a nearby object selected while the player stands still and let a direct tap select a different target. Display **Owned** at dungeon traders as the town Market already does. Both are demonstrated in the offline review.

The largest reward issue is **reselling equipment after repeated safe retreats**. Keep the safe exit and immediate use of found gear. Review resale alongside town prices in Review 35. The effects of restricting early equipment on character survival are large enough to warrant care.

## Floor variety

Each of 64 world seeds 0–63 contributed sixteen starting entrances across eight regions. Each entrance was tested at visit indices 0 and 1. This gives **2,048 starting visits and 4,087 floors**. Each visit was repeated with one controlled higher budget, cycling 125–300 BP across worlds, for a total of **4,096 visits and 8,174 floor instances**. The higher-budget sample checks construction and mandatory placement. It does not represent earned campaign progression.

| Current layout | Result at starting BP |
| --- | --- |
| One, two and three floors | 698, 661 and 689 visits |
| Six, eight, nine and twelve rooms | 1,014, 1,014, 1,008 and 1,051 floors |
| Distinct connection patterns | 1,296, counting grid orientation and the flooded crossing |
| Distinct patterns including site assignments | 4,077 out of 4,087 |
| No loop, one loop, two or more loops | 393, 2,420 and 1,274 floors |
| Bell, Relic and Seal | 678, 702 and 668 final floors |
| Optional Enemy encounters | 11,779 across the 4,087 floors |
| Floor traders | 2,720, all beside the entrance to their floor |
| One, two or three chests | 1,531, 1,552 and 1,004 floors |
| Two Cracked Stones | 1,391 floors, with both stones in the same room on 224 |

The map generator shuffles links, room sizes, contents and goals. Its rooms always sit on a three- or four-column rectangle, two or three rows deep. The Belfry and Kiln use the same structural rules. Every floor repeats the key, wheel and treasure pattern. The two locations have different art, names and combat themes, yet the player learns essentially one exploration routine. Of 1,024 Kiln visits, 354 also conclude by ringing a bell. I would keep the approved drawings and vary the routes before commissioning more rooms.

**Traders and secrets.** First-floor traders appeared on 1,368 of 2,048 entries. They make useful preparation stops. Later traders also stand at the entry, so a player who finds money on the floor often has to double back. Try placing some later traders at dry junctions. When a floor has two Cracked Stones, prefer separate eligible rooms. Neither change was included in the route estimates.

## How much backtracking is required?

The comparison counts doorways crossed, independent of character speed. A floor requires a repeat when **no** route through the required rooms can finish without visiting a room twice. It excludes optional treasure trips. A shortest route can repeat a room even where a longer route avoids it.

| Trial | Floors forcing a repeat | Final floors forcing a repeat | Final objectives reachable in ≤2 crossings |
| --- | ---: | ---: | ---: |
| Current | 1,152 / 4,087 | 674 / 2,048 | 71 |
| Distinct final requirements | 808 / 4,087 | 330 / 2,048 | 146 |
| Distinct goals plus a dry Kiln corridor where useful | 670 / 4,087 | 281 / 2,048 | 146 |

Today both Relic and Seal require the key and guardian. The Bell requires all three interactions. On seed 32 in the starting Belfry, this sends the player nine crossings through the floor. The wheel and guardian route takes three. Seed 7 in the starting Kiln shows the cost of simplifying the Seal. The route drops from four crossings to two. All mandatory fights remain in place. Try the short example as well as the long one before choosing.

**Discovery check.** A separate room search knew only previously entered rooms and the doors visible from them. It preferred the nearest unexplored room until all required locations were found, then returned to the goal. Across four direction preferences per floor, mean final-floor crossings changed from 7.96 to 6.94, then 6.88. People may search differently.

**Kiln study.** Only add an ordinary dry corridor if it makes a route without a repeated room possible and cuts the shortest route by at most two crossings. Never connect to the flooded vault. This affected 138 of 2,014 Kiln floors. On those floors, the search averaged 11.53 crossings before the extra link and 9.17 with it. This is a modest way to give the Kiln more connected galleries. It leaves room for a separate decision about the short finales.

These are route and collision prototypes. The deployed goal checks, room art and Journal were left intact. No alternate save files were generated.

## What exploration paid

Each of the 64 player archetypes was run from its first matching draft against the same two regional entrances, giving 128 matched starts per route. The driver follows legal 8×8 movement commands and resolves the actual fights. It knows the destinations, visits nearby loot first by Manhattan distance, declines optional bonus offers, skips purchases, and uses the same combat policy throughout. Wall-clock roaming is evaluated separately. Times cover walking inside the dungeon at 360 native pixels per second. They exclude fights, reading, loading and overworld travel.

| Route | Cleared / 128 | Median walk on clears | Median net Wealth on clears |
| --- | ---: | ---: | ---: |
| Required interactions and guardian only | 79 | 28 s | 40 |
| Also visit the flooded vault on every floor | 86 | 58 s | 52.5 |
| Open all chests | 90 | 68 s | 64 |
| Open every chest and Cracked Stone | 103 | 78 s | 65 |
| All treasure plus one optional fight on floor one | 73 | 93 s | 86 |
| Same single fight, skip Downtime | 74 | 93 s | 86 |
| All treasure plus one optional fight per floor | 61 | 93 s | 107 |

**Reading the comparison.** All treasure flipped 26 losses into victories and two victories into losses against the direct route. It can change equipment, turn choices, drainage and the effects at the guardian. Those factors were not isolated from each other. One optional fight paid more on successful trips, but 34 parties lost before reaching the guardian. The script always takes the first optional encounter on a chosen floor. A human can avoid bad matchups or invest the rewards. Human win rates remain unknown.

For one-, two- and three-floor trips the direct route took a median 15, 27 and 44 walking seconds respectively across all attempts. Gathering all treasure took 38, 76 and 119. Every fresh character faced exactly one final guardian. The higher-budget sample exercised two- and three-guardian visits and 621 floors with optional groups. Each required encounter remained solo.

**Downtime.** With one extra battle, 94 parties reached the guardian in both trials. Using a scene when hurt reduced wounded arrivals from 63 to 34. Two trips changed to victories and three to losses. In the extra-fight-per-floor trial, only nine trips spent all three scenes. The policy preferred unlimited Recovery, otherwise Rest. Recovery rolls, limited resources and different player tactics can change the outcome. Keep the current limit.

**Long encounter.** In the extra-fight-per-floor trial, Twin Chime against Winter Postmaster on Kiln seed 1, draft index 2, third floor, encounter 1524767287 reached the 350-decision cap. The driver fled and that trial counts as unsuccessful. Switching the script to the simpler combat policy at decision 150 finished the encounter by decision 235 and cleared the dungeon. The case demonstrates a policy limitation. It does not establish a combat lock.

## Safe exits and resale

All 128 first-floor treasure trips returned with coins or equipment without a victory. A second test ran 32 separate characters through five consecutive first-floor trips at the same entrance for each collection policy. They returned through the intended exit, sold the equipment in town and re-entered. All routes used actual commands and survived save replay. No clear, Training or town restock occurred.

| Collected before departure | Median Wealth gained over five trips | Range | Median travel including town |
| --- | ---: | ---: | ---: |
| All treasure | 453 | 167–795 | 215 s |
| Chests only | 260 | 81–451 | 179 s |
| Flooded vault only | 139 | 51–358 | 156 s |

In the first comparison, resale contributed 13,856 of 15,905 earned Wealth, about 87%. The median five-trip gain from coins alone was 58.5. A direct fresh clear paid 40 before bonus offers. This makes collecting and immediately selling gear attractive. There is still a reason to clear a dungeon because advancement and new entrances require completion.

These are **existing route choices**. They do not simulate changed prices or a loot lock. Review 35 should compare keeping equipment, selling it immediately and spending the proceeds. Check repeat returns against successful clears before changing rates. A blanket cut to treasure would also remove tools that helped 24 more parties reach town after a clear.

## Interaction checks

- **Ferry Trader.** Seed 0, draft index 2, Kiln. After collecting a Rainfall Tonic the player could still press Buy for 100 Wealth. The game closed the trader and reported “Duplicate Reward.” No money was lost. In the five-trip all-treasure sample, 26 of 109 trader visits offered at least one affordable duplicate after collection. The isolated correction matches the town Market and disables that button as Owned.
- **Chest focus.** Seed 6, draft index 0, Kiln. After one 800 ms movement tick the adjacent Crescent Ibis Gryphon took the panel action while the player remained beside the chest. Space then opened the Enemy prompt. Tapping the chest still worked. Across 1,906 independent approaches, 20 already had a different nearest target on arrival. Of 1,886 starting with the requested object, 148 switched to an Enemy within four ticks. In 43 cases the Enemy held focus across all four ticks. These are controlled waits from the initial formation.
- **Proposed focus rule.** Keep an already selected stationary object while the player stays put and the object remains usable. Continue to allow direct Enemy taps. Recompute after moving or using the object. This corrects focus changes after arrival. It does not decide which target should win the 20 initial overlaps. For those, test prioritizing a specifically tapped destination before changing nearest-target rules.
- **Journal.** It always lists the wheel beside the key even when draining only unlocks treasure. Distinguish optional treasure access from the Bell requirement. After the guard is beaten, the Seal should not instruct the player to defeat it again.

## Safety and consistency

All 2,048 paired re-entry comparisons changed the Expedition. Changing the BP budget on a matched visit preserved its floor seeds and goal. In 1,025 sampled floors with all bodies present, 22,558 interaction checks before and after drainage passed on the native grid. Each vault had exactly one flooded connection. Its wheel and the stair route remained accessible while the vault was closed. A connected component on the undirected grid also provides a return path. A further 29,112 target checks on the study geometry passed with 11,763 simulated roaming ticks across those floors. Other movement sequences remain possible.

All six Environmental Zone themes appeared. All 2,286 recurrences across both budget sets retained their original name and effects within a visit. In 500 of 2,048 fresh visits, no encounter had a Zone. A player going directly to the guardian could see one in 220 visits. Environmental themes alone cannot distinguish the two locations for most direct trips. Keep the approved frequencies.

Desktop and emulated landscape phone tests used the 0.8.21 package and actual imports. Tests covered the trader, chest, water, gate, stairs, keyboard and touch interactions, Journal and reload. A separate return trip preserved purchased stock, collected treasure, drainage, stairs and three consumed Downtime Scenes. A fourth was rejected. Re-entry restored a fresh map and three available scenes. Both proposed interface corrections were tested separately through an in-memory Vite server. No new art or production source was installed. Physical phone feel and human route preferences remain playtest questions.

## Reproduction

Use Bash, Node 24 and installed project dependencies at b516b03. The review package includes the study scripts for that revision. Run from the repository root. The review writes into `.artifacts/review34`. Use a locally installed Chromium through CHROMIUM_PATH if Playwright’s browser is unavailable.

```sh
npm run check
node --test --test-isolation=none tests/{downtime,dungeon,exploration,journey,regions,zone-hazards,zone-generation,zone-variants}.test.ts
node scripts/review34/floors.mjs 64
node scripts/review34/paths.mjs
node scripts/review34/discovery.mjs
node scripts/review34/native.mjs
node scripts/review34/focus.mjs
for start in 0 32
do
  node scripts/review34/play.mjs 32 "$start"
  node scripts/review34/play.mjs 32 "$start" --follow
done
node scripts/review34/play.mjs 64 0 --limits
node scripts/review34/play.mjs 1 5 --probe
node scripts/review34/returns.mjs
node scripts/review34/returns.mjs chests
node scripts/review34/returns.mjs vault
node scripts/review34/results.mjs
node scripts/review34/scenes.mjs
npm run build
node scripts/review34/browser.mjs
node scripts/review34/browser.mjs --candidate
node scripts/review34/report.mjs
node scripts/review34/report-test.mjs
```

The [Journey rules](GENERATION.md), [Environmental Zone standards](ENVIRONMENTAL-ZONES.md), [designer decisions](../AGENTS.md#dungeon-decisions) and [MUTTS sources](../SOURCES.md) govern the tests. The 1,024 matched route trials contain 1,252 fights. The separate return study covers 480 departures. No higher-tier win-rate tuning, production layout changes or new save generators are included.

## Approved release · 0.8.22

New Journeys use the distinct objectives and targeted Kiln corridor above. Existing Journeys retain their recorded map rules. Both receive stationary interaction focus and the Owned label. No new assets, economy changes, trader relocations or secret placement changes were approved here.

The historical study above runs at `5f35bf2` with the 0.8.21 engine. To compare the release with that study, retain its `.artifacts/review34/maps.json` from the floors and paths scripts, then run `node scripts/review34/verify.mjs` on the release. All 4,087 floors matched, with 1,346 keys omitted and 138 corridors added. Both water states passed 86,648 reachability checks after 32,732 roaming ticks. The regular test suite also covers Bell, Seal, Relic, locked stairs, vault access and v8 actions without needing prior study data.
