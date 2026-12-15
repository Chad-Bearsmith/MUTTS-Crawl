# MUTTS Crawl sources

The MUTTS rules and Tag data by Chad Bearsmith are used and adapted under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The Crawl rules adaptations share that license. The owner authorized reuse of the Companion and Foundry code and tests in this project.

## [Companion v.141 and Foundry 0.15.161](https://github.com/Chad-Bearsmith/MUTTS-Companion/tree/20940721ed334145e467c201f1e524a335205665)

See [the pin and designer rulings](AGENTS.md). Update these references with the pin. The game requires no upstream connection.

- `src/rules/{tags,conditions,chapters}.json` preserve the 18 published Core Tag files listed in `packages/data/index.ts`, `packages/data/conditions/reference.json` and the chapters from `packages/data/releases/srd.json`. The edition 35 snapshot replaces definitions by ID, drops null entries and appends release additions per source file in publication order. It includes the published Charges definition. Local changes are consolidation and formatting. `src/catalog.ts` binds the playable subset, including specific values of N and X.
- `src/rules/library.ts` adapts the integer arithmetic, nested costs and cap rules from `packages/core/src/library/build-cost.ts`. `timing.ts` extends the AP split calculation in `packages/core/src/library/skill-trackers.ts` to cover single-pool payments. Threshold logic adapts `packages/core/src/domain/play.ts` and R03, R09 and R14 for changing Health and Stamina. The remaining rules functions derive from the SRD sections named in the modules and in `tests/{rules,milestone4}.test.ts`. See [coverage](docs/RULES.md). Bellwater's permitted combinations, AI and controls are local.
- `src/generation.ts` and `tests/generation.test.ts` use SRD Character Creation (Flexible Basic), Enemy Rules (Basic Foe), Skill Rules, Skill Tags and Basics & Dice Rules. See `docs/RULES_REVIEW.md` R27–28 and `packages/core/src/library/{skill-totals,build-cost}.ts`. The generator spends general BP on combat Skills only and keeps dedicated pools separate. Fixed Tags occur once per Skill. Damage, Range 0–4 and [Lucky] use the published costs. Bellwater's themes, allocation preferences, draft choices and AI priorities are local game design.
- `src/independent.ts` snapshots the published Independent, Autonomous N, Anchored, Self-Directed, Stationary and Summon definitions from the same release and `packages/data/tags/{function,independent}.json`. The local budget check applies Flexible Basic per-Skill limits and the [designer-approved sandbox allowances](AGENTS.md#designer-decisions-for-crawl) for larger parties. `src/engine.ts`, `tests/independent.test.ts` and `tests/party.test.ts` adapt the SRD sections Independent Skills, Deployment Round, Order of Operations & Resolutions and Recovering from Defeated. Reference cases include `packages/core/src/library/skill-trackers.ts`, `apps/foundry/tests/parent-ap.test.mjs` and `apps/companion/tests/browser/independent.spec.ts`. Crawl resolves AP choices and Health rolls within its seeded turn sequence.
- `src/dice.ts` and `tests/dice.test.ts` adapt `apps/foundry/src/dice.ts` and `apps/foundry/tests/dice.test.ts`. They omit Improvement and change import paths and formatting.
- `src/engine.ts` and the field guide adapt Basics & Dice Rules, Skill Rules, Combat Rules, Damage & Defeat, Enemy Rules and Death & Consequences for a seeded duel. The approved solo policies are specific to Crawl. No GM, tracker or manual cost overrides are needed.
- Strike, Fire Bolt, Defend and Slow to Act are SRD examples. The other terminal Flaws bind Hinder X to one of the duel Skills. All four use 5 Flaw Points for the Bane and 50 for Static Magnitude 10. They grant no additional BP. No subsequent encounter runs in this slice.

- `src/journey/` connects the pinned Skill Advancement, Wealth & Rewards and Death & Consequences rules to Crawl’s town, solo encounter selection, Reward rates, prices, fusion, evolution and personal Flaw Objectives. Those playtest policies are local to Crawl.

- `src/dungeon/` uses the pinned SRD Environmental Zones and Blind Bane through the existing combat engine. The Downtime implementation follows SRD 35 *Damage & Defeat* and *Scenes & Downtime* with the [approved activity, recovery and advancement decisions](AGENTS.md#designer-decisions-for-crawl). The Belfry layout, mist placement, sluices, treasure, merchants, Expedition earnings and permanent discoveries are Crawl content.

## Presentation

Twin Flames, the original MUTTS Crawl launcher artwork, supplies the favicon and the two PWA installation sizes. The earlier game artwork and in-game icons have been retired. The approved eight-character reference is for design review only. No runtime image generation service is used.

The inactive interface references Jersey 10 and Nunito Sans via Fontsource under the SIL Open Font License. The 8.5 notice ships no fonts, libraries or images. Restore dependency and font notices with the playable build.
