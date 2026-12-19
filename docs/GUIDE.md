# MUTTS Crawl · Playable Journey

[Play on GitHub Pages](https://chad-bearsmith.github.io/MUTTS-Crawl/) or run `npm run dev` and open `/MUTTS-Crawl/` on the local Vite server.

## Getting Started

The installed app requests fullscreen landscape at launch. In a phone browser, the first title-menu choice also requests fullscreen when supported. If you exit or decline, the game waits until the next launch to ask again. Use **Settings → Toggle Fullscreen** to switch manually where the browser allows it. Some devices control the installed app’s fullscreen mode themselves.

The game always fits the largest whole multiple of 960 × 540 physical pixels inside the safe area. Fullscreen can double the game size when hiding browser controls frees enough space for 1920 × 1080. Extra space stays outside the frame.

Choose New Journey, choose a character and enter a name. Open Rolled Builds and select a Skill name to inspect its Tags. Choose one of three builds and select Begin Journey to create a separate save. Each build starts with six 100 BP Skills plus Universal Skills. All [72 models](visual/README.md#shared-character-roster) are available immediately. Your choice stays with this Journey.

Walk with the arrow keys, WASD, the direction pad or taps on open ground. Tap a site to approach it. Movement stops quietly at obstacles. Space, E or Enter interacts nearby. A fresh Space dismisses a message. M opens the map or Journal. Esc opens the Journey Menu. On a touch screen, tap the small map to read the Journal even beside a door. Choose Downtime there. The landscape view needs at least 960 × 540 physical pixels after safe insets.

In combat, deploy, choose a Skill and select a legal target. Move and End Turn are in the side panel. Check the Battle Log for rolls, Damage Value and ongoing effects. The Journey Menu includes the Bestiary. Each encountered form gets one headshot and name across local Journeys. There are no entry details, counts or unlocks.

If a Skill finds no eligible Bane or Boon to Remove, you can still use it. Its other effects resolve as usual. For delayed Skills, removal choices lock when you select targets, either when you roll or when the Skill comes due.

## Saves and Offline Play

Choose Continue to resume a save. In the Journey Menu, wait for Saved Locally before closing the browser. Manage Saves on the title screen can export, import or delete a Journey. Exports use `journey-v11` and include the seed, generator revision, draft, identity and decisions. The Remove fix changes which combat choices are available. Earlier playtest Journeys cannot resume or be imported. You can still export or delete them in Manage Saves. Browser storage belongs to this device and site. Export a copy before clearing it.

The first visit downloads the complete game for offline use, including music. Allow about 75 MB of free storage. Keep the page open until installation finishes. In Settings, adjust Music and Sound Effects independently from 0% to 100%. Each starts at the original mix level. Use the On/Off buttons to mute either channel without losing its setting. These preferences apply to every Journey on the device. Choose Install Update in Settings when an update is waiting.

## Journey

The seed assigns each town a distinct Market keeper, Fusion artisan and herbalist. Read `j.residents[j.world.town]` for their model keys. Dungeon merchants receive a `model` on their site for that expedition. These assignments exclude the player, survive reloads and have no effect on stock, prices or rolls.

The pilot uses one 60 × 38 region with two towns, four landmarks and two initial dungeon entrances. Each dungeon completion replaces only the defeated overworld Enemies, once. The pilot opens extra approaches to the Kiln after clears two and four. See the [regeneration rules](GENERATION.md#journey-generation-and-regeneration) for what persists.

- Towns offer free Rest, markets, Fusion, transfers and personal Flaw treatment. Weaken or remove personal Flaws with Wealth, or spend a rare relief Reward to remove one. Independent funding Flaws stay with their owner.
- Leave town through `{type: "explore", native: true}`. Use `stride` outdoors and `walk` in dungeons. The older coarse paths remain available to headless tests only. Landmark visits and story reads leave no entry in saves or collections. Use `interact` nearby to read its story, enter a town or dungeon, or choose a battle. The overworld connects both towns, sights, visible Enemies and the two dungeons. Movement has no environmental checks or hidden battles.
- Each Journey battle has one Enemy. Defeat the opposition or resolve Death or Consequence. A streak pays 10, 15 and then 20 Wealth per victory. A safe return banks earnings. A Consequence forfeits unspent earnings and requires a separate Rest. Combat Environmental Zones remain.

## Flooded Belfry and Sunken Kiln

The Belfry and Sunken Kiln generate fresh layouts on entry. Each floor has a flooded treasure chamber. Use the Sluice Wheel to restore the only crossing. The seed and visit determine the variant and goal. Collect keys, recover a relic, ring the bell or defeat the Guardian as required. Return through an exit. Only a cleared dungeon grants Training followed by Improvement. Three Downtime Scenes are shared across floors. Each character and Independent Skill can Rest or use a legal Recovery Skill in each scene.

## Local Checks

Use Node.js 24 and run these commands from the repository root.

```sh
npm ci
npm run check
npm test
node scripts/journeys.mjs 12 4
node scripts/journeys.mjs 12 12 belfry
npm run build
npx playwright install chromium
npm run test:browser
npm run test:playable
npm run check:routes
```

The two Journey simulations use actual travel commands and compare replayed state. The second alternates between both dungeons. Standalone engine tests can still exercise group combat. The packaged checks use temporary Chromium profiles on ports 4173, 4199 and 4213. They exercise the entry point, reference files, landscape geometry, travel, offline play, saves, encounters and progression. The route sweep checks native footprints across 256 seeds.

GitHub Actions verifies the release on main and deploys only `dist/` to Pages. See the [rebuild plan](PLAYABLE-REBUILD.md) and [rules coverage](RULES.md).

## Rules Credit

The [MUTTS rules](https://github.com/Chad-Bearsmith/MUTTS-Companion) by Chad Bearsmith are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This game adapts a subset of those rules for single-player combat. See [sources](../SOURCES.md).
