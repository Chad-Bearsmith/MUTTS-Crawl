# MUTTS Crawl sources

The MUTTS rules and Tag data by Chad Bearsmith are used and adapted under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The Crawl rules adaptations share that license. The owner authorized reuse of the Companion and Foundry code and tests in this project.

## Current rules baseline · SRD 42

[Published edition 42](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/ecfc87e05f64f44f6dfcc27342eaddc13c8e6b0e/packages/data/releases/srd.json) by Chad Bearsmith, content version `1.1.42`, rules revision `sha256:889ef4e9d939c6742d656d51d8e766b42693b7e935ba57832e54206ba35d09b8`. See the [pinned repository](https://github.com/Chad-Bearsmith/MUTTS-Companion/tree/ecfc87e05f64f44f6dfcc27342eaddc13c8e6b0e) for the chapter and Tag overrides, the Tag Library and designer rulings. The previous baseline and intervening changes are attributed below.

The offline chapters and Tag definitions use the edition 42 snapshot. [Review 58](docs/BUILD-REVIEW-58.md) applies *Damage & Defeat*, *Enemy Rules*, *Trigger Events*, *Reaction Skills* and the Restriction and Flaw Tags. The published ×5 formula supersedes the ×3 calculation still present in `packages/core/src/domain/play.ts` at this pin. Crawl chooses destinations and Critical results for [Automatic] under the rule delegating decisions to the GM.

## Selections update

Crawl 0.8.18 incorporates *Selections* from Chad Bearsmith’s [SRD 40](https://github.com/Chad-Bearsmith/MUTTS-Companion/commit/b8dcbe4d597c7ea765deb1a0e8cd4b79b2e52016) and the final [SRD 41](https://github.com/Chad-Bearsmith/MUTTS-Companion/commit/7fef886ca2189018d6d81e60619e93984142517a) rules text for [Multiremoval], [Automatic], [Delay] and [Delayed N], under the license above. Source file `packages/data/releases/srd.json`, edition 41, rules revision `sha256:d46e82fc64aa0e8047cfec820f6b13180d28126cc13ee2e2b206c32832e7f775`. The local chapter and four Tag entries override the corresponding text in the snapshot below. Tag IDs, prices, other definitions and Crawl rulings retain their existing sources.

## Skill Advancement update

Crawl 0.8.15 uses the mandatory Tag exception in *Upgrading a Skill* from Chad Bearsmith’s [published SRD 38](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/main/packages/data/releases/srd.json) under the license above. The reviewed file has Git blob ID `0c4c92c298a2c9d7fc61387c3511c25ac62b2de3`. The designer extended the exception to Crawl Tag Rewards and confirmed that both Tags receive funding. Other rules and Tag prices retain the baseline below and existing designer rulings.

## [Companion v.141 and Foundry 0.15.161](https://github.com/Chad-Bearsmith/MUTTS-Companion/tree/20940721ed334145e467c201f1e524a335205665)

See [the pin and designer rulings](AGENTS.md). Update these references with the pin. The game requires no upstream connection.

- `src/rules/{tags,conditions,chapters}.json` preserve the 18 published Core Tag files listed in `packages/data/index.ts`, `packages/data/conditions/reference.json` and the chapters from `packages/data/releases/srd.json`. The consolidated snapshot replaces definitions by ID, drops null entries and appends release additions per source file in publication order. It includes the published Charges definition. Local changes are consolidation and formatting. `src/catalog.ts` binds the playable subset, including specific values of N and X.
- `src/rules/library.ts` adapts the integer arithmetic, nested costs and cap rules from `packages/core/src/library/build-cost.ts`. `timing.ts` extends the AP split calculation in `packages/core/src/library/skill-trackers.ts` to cover single-pool payments. Threshold logic adapts `packages/core/src/domain/play.ts` and R03, R09 and R14 for changing Health and Stamina. The remaining rules functions derive from the SRD sections named in the modules and in `tests/{rules,milestone4}.test.ts`. See [coverage](docs/RULES.md). Bellwater's permitted combinations, AI and controls are local.
- `src/generation.ts` and `tests/generation.test.ts` use SRD Character Creation (Flexible Basic), Enemy Rules (Basic Foe), Skill Rules, Skill Tags and Basics & Dice Rules. See `docs/RULES_REVIEW.md` R27–28 and `packages/core/src/library/{skill-totals,build-cost}.ts`. The generator spends general BP on combat Skills only and keeps dedicated pools separate. Fixed Tags occur once per Skill. Damage, Range 0–4 and [Lucky] use the published costs. Bellwater's themes, allocation preferences, draft choices and AI priorities are local game design.
- `src/independent.ts` snapshots the published Independent, Autonomous N, Anchored, Self-Directed, Stationary and Summon definitions from the same release and `packages/data/tags/{function,independent}.json`. The local budget check applies Flexible Basic per-Skill limits and the [designer-approved sandbox allowances](AGENTS.md#designer-decisions-for-crawl) for larger parties. `src/engine.ts`, `tests/independent.test.ts` and `tests/party.test.ts` adapt the SRD sections Independent Skills, Deployment Round, Order of Operations & Resolutions and Recovering from Defeated. Reference cases include `packages/core/src/library/skill-trackers.ts`, `apps/foundry/tests/parent-ap.test.mjs` and `apps/companion/tests/browser/independent.spec.ts`. Crawl resolves AP choices and Health rolls within its seeded turn sequence.
- `src/dice.ts` and `tests/dice.test.ts` adapt `apps/foundry/src/dice.ts` and `apps/foundry/tests/dice.test.ts`. They omit Improvement and change import paths and formatting.
- `src/engine.ts` and the field guide adapt Basics & Dice Rules, Skill Rules, Combat Rules, Damage & Defeat, Enemy Rules and Death & Consequences for a seeded duel. The approved solo policies are specific to Crawl. No GM, tracker or manual cost overrides are needed.
- Strike, Fire Bolt, Defend and Slow to Act are SRD examples. The other terminal Flaws bind Hinder X to one of the duel Skills. All four use 5 Flaw Points for the Bane and 50 for Static Magnitude 10. They grant no additional BP. No subsequent encounter runs in this slice.

- `src/journey/` connects the pinned Skill Advancement, Wealth & Rewards and Death & Consequences rules to Crawl’s town, solo encounter selection, Reward rates, prices, fusion, evolution and personal Flaw Objectives. Those playtest policies are local to Crawl.

- `src/dungeon/` uses the pinned SRD Environmental Zones and Blind Bane through the existing combat engine. The Downtime implementation follows SRD 35 *Damage & Defeat* and *Scenes & Downtime* with the [approved activity, recovery and advancement decisions](AGENTS.md#designer-decisions-for-crawl). The Belfry layout, mist placement, sluices, treasure, merchants, Expedition earnings and permanent discoveries are Crawl content.

## Presentation

[B · Full Title](docs/visual/approved/launcher-01/B-Full-Title.png) is original MUTTS Crawl artwork based on The Crossing and supplies both PWA installation sizes. The [Golden M favicon](docs/visual/approved/favicon-01/01-Golden-M.png) was drawn on a 16×16 grid using the Full Title palette. The earlier game artwork and in-game icons have been retired. The [official native sprites](docs/visual/README.md) were reconstructed directly from the approved eight-character design sheet. The native sprites are the sole visual baseline. The source illustration is [retired and archived](docs/visual/retired-do-not-use/README.md) for provenance only. No runtime image generation service is used.

The inactive interface references Jersey 10 and Nunito Sans via Fontsource under the SIL Open Font License. The 8.5 notice ships no fonts, libraries or images. Restore dependency and font notices with the playable build.
