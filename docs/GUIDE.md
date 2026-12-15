# Milestone 8.5 Development Guide

This revision is intentionally unplayable. The build contains a static notice only. The [previous Pages playtest](https://chad-bearsmith.github.io/MUTTS-Crawl/) uses [the Milestone 8 guide](https://github.com/Chad-Bearsmith/MUTTS-Crawl/blob/a02c9d6/docs/GUIDE.md).

## Journey

Use `journey(seed, choice, identity)` in [journey.ts](../src/journey/journey.ts) to start a character. Each of the three drafts uses six 100 BP purchases plus the Universal pool. The optional name and model are fixed at creation. The eight model keys follow the approved reference in reading order and contain no drawings. All are available immediately. Discoveries grant no power or unlocks.

Use `advance` for commands and `restore(encode(journeyState))` to check replay. The current format stores the seed, draft, identity and decisions. Derived state is reconstructed. Earlier builds are incompatible.

- Towns offer free Rest, markets, Fusion, transfers and personal Flaw treatment. Weaken or remove personal Flaws with Wealth, or spend a rare relief Reward to remove one. Independent funding Flaws stay with their owner.
- Leave town through `explore`. Walk to a site with `stride` and use `interact` nearby. The overworld connects both towns, sights, visible Enemies and the two dungeons. Movement has no environmental checks or hidden battles.
- Each Journey battle has one Enemy. Defeat the opposition or resolve Death or Consequence. A streak pays 10, 15 and then 20 Wealth per victory. A safe return banks earnings. A Consequence forfeits unspent earnings and requires a separate Rest. Combat Environmental Zones remain.

## Flooded Belfry

The Belfry and Sunken Kiln generate fresh layouts on entry. The seed and visit determine the variant and goal. Collect keys, recover a relic, ring the bell or defeat the Guardian as required. Return through an exit. Only a cleared dungeon grants Training followed by Improvement. Three Downtime Scenes are shared across floors. Each character and Independent Skill can Rest or use a legal Recovery Skill in each scene.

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
```

The two Journey simulations use actual travel commands and compare replayed state. The second alternates between both dungeons. Standalone engine tests can still exercise group combat. The browser checks verify the absence of gameplay, assets and service workers. An isolated, in-memory layout also checks the landscape gate and exact framebuffer geometry without importing game content. Previous interactive tests are kept as `*.legacy.ts` for revision when play resumes.

Actions verifies main. The Pages job requires a production service worker, which 8.5 omits. Restore offline packaging, notices and interactive browser coverage with the reviewed [art rebuild](ASSETS.md). See the [plan](PLAN.md) and [rules coverage](RULES.md).

## Rules Credit

The [MUTTS rules](https://github.com/Chad-Bearsmith/MUTTS-Companion) by Chad Bearsmith are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This game adapts a subset of those rules for single-player combat. See [sources](../SOURCES.md).
