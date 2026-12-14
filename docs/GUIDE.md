# Bellwater Causeway sandbox guide

Choose a starting zone, then select **Deploy**. Strike in the same Combat Zone or cast Fire Bolt up to two zones away. Moving one zone costs 1 AP. Ending a turn with AP left lets you Defend during the frog's turn. The book opens the field guide. The arrow menu restarts the duel, changes the seed and imports or exports a save.

The sandbox starts at seed 7. Initiative determines deployment order. No one has a Surprise turn in this encounter, so ordinary combat starts in Round 3. A surviving character keeps the chosen Flaw on the final build screen. Each new duel starts fresh.

## Roll builds

Select **Roll builds** before deployment or in the restart menu. Inspect three builds for the same seed. Each faces the same generated Lantern Frog. Tap a Skill for its Tags, BP and Skill Total. Expand the frog’s sheet to scout its Skills. **Reroll** changes the seed. **Use build** replaces the current save and starts deployment. Closing the preview leaves the duel alone. **Start duel** returns to the fixed sandbox.

- Rowan spends 600 Skill BP across all Skills, including each Independent and its own purchases. The first draft has one companion, the second has two and the third is solo. These choices reflect the current generator’s spending preferences. The larger fixed sandbox allowances never apply.
- The Basic Foe spends 300 Skill BP. Its 100 dedicated Expertise BP stay separate and unused in this duel. Each side spends a separate 100 Universal BP on Health and Stamina.
- Check the Tags each time. A familiar companion can have different movement rules, AP and Skills. Choose whether to deploy each Summon. Range numbers are exact distances. A Skill with 0 and 4 can hit in the same zone or four zones away. ★ marks [Lucky], which grants Advantage and cancels Disadvantage.
- Try seed **7**, first build, from Zone II. Dream Gale reaches the frog in Zone IV. Dusk Jolt needs distance 0 or 4. Try seed **18**, second build, for two Summons.

## Independent Skills

In a fixed duel, before deploying, tap any combination of **Pip**, **Cog** and **Glim**. Tap again to remove one or choose **Solo** to clear the party. Each named companion is available once. Tap a portrait below the bridge to choose who acts. **End turn** ends the shared turn. A gold pointer marks the acting fighter. Open **Target** to choose the enemy, self or an ally by portrait, zone and distance. Press Escape to cancel. Choosing a target costs no AP. A turquoise number beside a zone counts its companions. After deployment, tap any occupied zone’s Roman numeral to inspect everyone there. This pauses enemy actions while the window is open and keeps your target and AP unchanged. On desktop, hover over an attack or focus it with Tab to preview its cost, Skill Total, Damage type, range and current distance in the battle log area.

Rowan’s three Skills cost 300 BP. Each Independent and its two Skills cost another 300 BP. The sandbox uses 600 Skill BP for zero or one companion, 900 for two and 1,200 for three. The extra allowance is specific to this playtest. The separate 100 Universal BP and each Skill Total stay the same. Only Rowan can share AP with companions.

| Companion | How to play |
| --- | --- |
| Pip, a Bellcat | Spend Rowan’s AP to move Pip into the frog’s zone and use Bell Bash. Keep 1 AP for Defend. Pip has Health 50. |
| Cog, a clockwork owl | Cog is Anchored to Rowan. Pick whose AP pays for Kiln Spark or Defend when both have AP. Cog has Health 10 and Autonomous 1. |
| Glim, a summoned light | Choose whether to deploy together. Summon or withdraw for free during Rowan’s turn. Glim is Stationary, has Health 10 and spends only its own Autonomous 1 AP. Moving Rowan leaves Glim behind. |

The heart shows remaining Damage before Defeat. Companions track Damage, rolls and Improvement separately. A Defeated companion loses only its own AP and rolls Health at the beginning of Rowan’s turn while present. Choose the order of Health rolls when several are Defeated. A Critical Failure removes that companion for the duel. Pip can recover on a Critical Success. With Health 10, Cog and Glim cannot roll a successful double in these builds.

The sandbox applies the separate Autonomous deployment grant during deployment. No actions or Reactions are available in the Deployment Round. Unspent private AP expires at the start of Rowan’s next turn. Redeploying Glim in the same turn does not refresh AP. The field guide shows Tag text, Skill Totals and BP.

| Keyboard | Action |
| --- | --- |
| 1–5, Enter | Select a zone and deploy |
| A / D | Move left or right |
| S / F | Physical or fire attack in a fixed duel |
| 1–8 on your turn | Generated attacks in reading order, starting at the top left |
| E | End turn |
| R / P | Defend or pass |
| Tab, Enter, Escape | Navigate, activate, close a dialog |

## Local development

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

## Installation and deployment

Use HTTPS or localhost to install the PWA. Let the production page finish caching before disconnecting. Saves use IndexedDB on that origin. The seed and command history restore pending choices. Save format 1, content revision 4, reads fixed duels from revisions 1–3. Generated saves also record the draft choice and generator version (`bellwater-1`). Incompatible versions and illegal commands are rejected. Export a backup before changing devices or origins.

Work directly on `main`. GitHub Actions checks pushes and pull requests. To publish an approved release, select **GitHub Actions** as the [Pages source](https://github.com/Chad-Bearsmith/MUTTS-Crawl/settings/pages) and run **Duel checks and Pages** manually on `main`. The workflow tests the game and uploads only `dist/` to [GitHub Pages](https://chad-bearsmith.github.io/MUTTS-Crawl/). A waiting service worker offers a save and update action.

## Scope

This is a single encounter. Generated builds currently combine single-type Damage attacks, exact Range Tags, self-only Defend, optional [Lucky] and supported Independent Tags. Taming, rewards, Skill evolution and linked encounters remain future work.

- [Development plan](PLAN.md)
- [Contributor instructions and pinned rules](../AGENTS.md)
- [Source and licensing notes](../SOURCES.md)

## Rules credit

The [MUTTS rules](https://github.com/Chad-Bearsmith/MUTTS-Companion) by Chad Bearsmith are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This game adapts a subset of those rules for a single-player duel.
