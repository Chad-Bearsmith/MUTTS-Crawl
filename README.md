# MUTTS Crawl

A standalone, single-player, classless, turn-based roguelite RPG powered by MUTTS (Modular Universal Tag-based Tabletop System).

**Handcraft the building blocks, not the builds.** Explore a pixel-art world, venture into shifting dungeons, and discover Skills assembled from Tags. The aim is to let a build evolve through play, from the ranges a Skill can reach to the Reactions and companions that change how a turn unfolds.

The first setting is kitchen-sink JRPG fantasy. Imagine a marsh town where lantern frogs light the streets. Every so often, one evolves into a walking lighthouse and wanders off with the night shift. Across the water, a sunken bell tower is ringing for the first time in a hundred years.

Every Defeat carries a cost. **Death or Consequence** lets you end the run or keep your character and accept a lasting consequence, such as a Flaw shaped by the encounter. You’ll see exactly what it does before you decide.

## Play the Bellwater Causeway duel

Choose a starting zone, then select **Deploy**. Strike in the same Combat Zone or cast Fire Bolt up to two zones away. Moving one zone costs 1 AP. Ending a turn with AP left lets you Defend during the frog's turn. The book opens the field guide. The arrow menu restarts the duel, changes the seed and imports or exports a save.

The sandbox starts at seed 7. Initiative determines deployment order. No one has a Surprise turn in this encounter, so ordinary combat starts in Round 3. A surviving character keeps the chosen Flaw on the final build screen. Each new duel starts fresh.

| Keyboard | Action |
| --- | --- |
| 1–5, Enter | Select a zone and deploy |
| A / D | Move left or right |
| S / F | Strike or Fire Bolt |
| E | End turn |
| R / P | Defend or pass |
| Tab, Enter, Escape | Navigate, activate, close a dialog |

### Local development

Use Node 24 (pinned in `.node-version`).

```sh
npm ci
npm run dev
```

Open the Vite server at `/MUTTS-Crawl/`. Development mode omits offline caching.

```sh
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm run preview
```

Set `CHROMIUM_PATH` to use an installed Chromium. The browser suite uses the built site and a separate preview server on port 4173. Stop any manual preview on that port before testing. To make a downloadable standalone HTML file, run `npm run portable`. Open `.artifacts/MUTTS-Crawl.html` in a browser that allows local HTML. Local file storage varies by browser.

### Installation and deployment

Use HTTPS or localhost to install the PWA. Let the production page finish caching before disconnecting. Saves use IndexedDB on that origin. The seed and command history restore pending choices. Save format 1 rejects incompatible imports. Export a backup before changing devices or origins.

GitHub Actions checks pushes and pull requests. To release, set Pages to GitHub Actions and run **Duel checks and Pages** manually on `main`. Only `dist/` deploys to [the intended Pages location](https://chad-bearsmith.github.io/MUTTS-Crawl/). A waiting service worker offers a save and update action.

### Scope

This is a single encounter with fixed Skill compositions and seeded combat. The engine supports the duel's specific Tag combinations. The overworld, run progression, Independent Skills and generated builds are future milestones.

- [Development plan](docs/PLAN.md)
- [Contributor instructions and pinned rules](AGENTS.md)
- [Source and licensing notes](SOURCES.md)

## Rules credit

The [MUTTS rules](https://github.com/Chad-Bearsmith/MUTTS-Companion) by Chad Bearsmith are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This game adapts a subset of those rules for a single-player duel.
