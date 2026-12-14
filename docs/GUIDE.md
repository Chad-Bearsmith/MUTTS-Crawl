# Bellwater Causeway sandbox guide

Choose a starting zone, then select **Deploy**. Strike in the same Combat Zone or cast Fire Bolt up to two zones away. Moving one zone costs 1 AP. Ending a turn with AP left lets you Defend during the frog's turn. The book opens the field guide. The arrow menu restarts the duel, changes the seed and imports or exports a save.

The sandbox starts at seed 7. Initiative determines deployment order. No one has a Surprise turn in this encounter, so ordinary combat starts in Round 3. A surviving character keeps the chosen Flaw on the final build screen. Each new duel starts fresh.

## Inspect and use Skills

Hover, focus or tap a Skill name for its combined effects. Inspect any bracketed Tag for its rule and cost. Select **Use** to spend AP. **Stunt** previews a temporary Tag for one attack with a separate Skill Total Penalty of 10 plus its cost. When a target is outside the printed distances, try [Any]. The book includes the full searchable SRD, including rules beyond this encounter.

## Roll builds

Select **Roll builds** before deployment or in the restart menu. Inspect three builds for the same seed. Each faces the same generated Lantern Frog. Tap a Skill for its Tags, BP and Skill Total. Expand the frog’s sheet to scout its Skills. **Reroll** changes the seed. **Use build** replaces the current save and starts deployment. Closing the preview leaves the duel alone. **Start duel** returns to the fixed sandbox.

- Rowan spends 600 Skill BP across all Skills, including each Independent Skill and its own purchases. The first draft has one Independent Skill, the second has two and the third has none. These choices reflect the current generator’s spending preferences. The larger fixed sandbox allowances never apply.
- The Basic Foe spends 300 Skill BP. Its 100 dedicated Expertise BP stay separate and unused in this duel. Each side spends a separate 100 Universal BP on Health and Stamina.
- Check the Tags each time. An Independent Skill with familiar artwork can have different movement rules, AP and Skills. Choose whether to deploy each Summon. Range numbers are exact distances. A Skill with 0 and 4 can hit in the same zone or four zones away. [Lucky] grants Advantage and cancels Disadvantage.
- Try seed **7**, first build, from Zone II. Dream Gale reaches the frog in Zone IV and carries [Hinder Attack] and [3 Charges]. Dusk Jolt needs distance 0 or 4. Try seed **18**, second build, for two Summons.

## Independent Skills

Independent Skills belong to the build. Under **Restart and saves**, select **Start 1,200 BP example** for Rowan with Pip, Cog and Glim. Only Glim has [Summon] in this example. Choose whether Glim starts deployed. **Start duel** uses Rowan’s original three Skills.

Select a portrait to act. **End turn** ends the shared turn. Open **Target** to choose an enemy, self or ally. Tap an occupied zone’s Roman numeral to inspect its occupants. Inspection pauses enemy actions without changing the target or spending AP.

Rowan’s three Skills cost 300 BP. Each fixed Independent Skill and its two Skills cost another 300 BP. The fixed sandbox allows 600 Skill BP with zero or one Independent Skill, 900 with two and 1,200 with three. The separate 100 Universal BP and Skill Totals stay unchanged.

| Independent Skill | How to play |
| --- | --- |
| Pip, a Bellcat | Spend Rowan’s AP to move Pip into the frog’s zone and use Bell Bash. Keep 1 AP for Defend. Pip has Health 50. |
| Cog, a clockwork owl | Cog is Anchored to Rowan. Pick whose AP pays for Kiln Spark or Defend when both have AP. Cog has Health 10 and Autonomous 1. |
| Glim, a summoned light | Choose whether to deploy together. Summon or withdraw for free during Rowan’s turn. Glim is Stationary, has Health 10 and spends only its own Autonomous 1 AP. Moving Rowan leaves Glim behind. |

The heart shows remaining Damage before Defeat. Independent Skills track Damage, rolls and Improvement separately. A Defeated Independent Skill loses only its own AP and rolls Health at the beginning of Rowan’s turn while present. Choose the order of Health rolls when several are Defeated. A Critical Failure removes that Independent Skill for the duel. Pip can recover on a Critical Success. With Health 10, Cog and Glim cannot roll a successful double in these builds.

The sandbox applies the separate Autonomous deployment grant during deployment. No actions or Reactions are available in the Deployment Round. Unspent private AP expires at the start of Rowan’s next turn. Redeploying Glim in the same turn does not refresh AP. The field guide shows Tag text, Skill Totals and BP.

| Keyboard | Action |
| --- | --- |
| 1–5, Enter | Select a zone and deploy |
| A / D | Move left or right |
| S / F | Physical or fire attack in a fixed duel |
| 1–8 on your turn | Generated Actions in reading order, starting at the top left |
| E | End turn |
| R / P | Use the offered Reaction or pass |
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

Use HTTPS or localhost to install the PWA. Let the production page finish caching before disconnecting. Saves use IndexedDB on that origin. The seed and command history restore pending choices. Save format 1, content revision 5, reads revisions 1–4. Old deployment selections migrate to fixed purchases. Generated saves retain their version and draft choice. New drafts use `bellwater-2`. Version `bellwater-1` remains available for replay. Incompatible versions and illegal commands are rejected. Export a backup before changing devices or origins.

Work directly on `main`. GitHub Actions checks pushes and pull requests. To publish an approved release, select **GitHub Actions** as the [Pages source](https://github.com/Chad-Bearsmith/MUTTS-Crawl/settings/pages) and run **Duel checks and Pages** manually on `main`. The workflow tests the game and uploads only `dist/` to [GitHub Pages](https://chad-bearsmith.github.io/MUTTS-Crawl/). A waiting service worker offers a save and update action.

## Scope

This is a single encounter. Generated Skills can impose Banes, grant Boons, Recover, remove Hinder Attack, grant Passive benefits and react to Defend. [Oppose] before resolution can reduce the defender’s opposition. A late declaration cannot change an already resolved effect. See [rules coverage](RULES.md) for the current boundaries. Taming, rewards, Skill evolution and linked encounters remain future work.

- [Development plan](PLAN.md)
- [Contributor instructions and pinned rules](../AGENTS.md)
- [Source and licensing notes](../SOURCES.md)

## Rules credit

The [MUTTS rules](https://github.com/Chad-Bearsmith/MUTTS-Companion) by Chad Bearsmith are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This game adapts a subset of those rules for a single-player duel.
