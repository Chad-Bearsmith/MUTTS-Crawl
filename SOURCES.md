# MUTTS Crawl sources

The MUTTS rules and Tag data by Chad Bearsmith are used and adapted under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The Crawl rules adaptations share that license. The owner authorized reuse of the Companion and Foundry code and tests in this project.

## [Companion v.138 and Foundry 0.15.156](https://github.com/Chad-Bearsmith/MUTTS-Companion/tree/7db8e63495efafc6c5b2bfd81c9679eb4d54daff)

See [the pin and designer rulings](AGENTS.md). Update these references with the pin. The game requires no upstream connection.

- `src/catalog.ts` contains selected, flattened IDs, labels, text and fixed costs from `packages/data/tags/{function,effect,damage,unique,trigger,opposition,restriction,range,flaw-function,flaw-bane}.json` with the `packages/data/releases/srd.json` edition 33 definition overrides applied as in `packages/data/index.ts`. Inherent Functions are shown with zero extra cost. Only combinations validated by `src/skills.ts` and `src/independent.ts` and the fixed Universal Skills and terminal Flaws are supported.
- `src/generation.ts` and `tests/generation.test.ts` use SRD Character Creation (Flexible Basic), Enemy Rules (Basic Foe), Skill Rules, Skill Tags and Basics & Dice Rules. See `docs/RULES_REVIEW.md` R27–28 and `packages/core/src/library/{skill-totals,build-cost}.ts`. The generator spends general BP on combat Skills only and keeps dedicated pools separate. Fixed Tags occur once per Skill. Damage, Range 0–4 and [Lucky] use the published costs. Bellwater's themes, allocation preferences, draft choices and AI priorities are local game design.
- `src/independent.ts` snapshots the published Independent, Autonomous N, Anchored, Self-Directed, Stationary and Summon definitions from the same release and `packages/data/tags/{function,independent}.json`. The local budget check applies Flexible Basic per-Skill limits and the [designer-approved sandbox allowances](AGENTS.md#designer-decisions-for-crawl) for larger parties. `src/engine.ts`, `tests/independent.test.ts` and `tests/party.test.ts` adapt the SRD sections Independent Skills, Deployment Round, Order of Operations & Resolutions and Recovering from Defeated. Reference cases include `packages/core/src/library/skill-trackers.ts`, `apps/foundry/tests/parent-ap.test.mjs` and `apps/companion/tests/browser/independent.spec.ts`. Crawl resolves AP choices and Health rolls within its seeded turn sequence.
- `src/dice.ts` and `tests/dice.test.ts` adapt `apps/foundry/src/dice.ts` and `apps/foundry/tests/dice.test.ts`. They omit Improvement and change import paths and formatting.
- `src/engine.ts` and the field guide adapt Basics & Dice Rules, Skill Rules, Combat Rules, Damage & Defeat, Enemy Rules and Death & Consequences for a seeded duel. The approved solo policies are specific to Crawl. No GM, tracker or manual cost overrides are needed.
- Strike, Fire Bolt, Defend and Slow to Act are SRD examples. The other terminal Flaws bind Hinder X to one of the duel Skills. All four use 5 Flaw Points for the Bane and 50 for Static Magnitude 10. They grant no additional BP. No subsequent encounter runs in this slice.

## Presentation

All sprites, scenery, interface artwork, animation and sounds are original to Crawl. Jersey 10 and Nunito Sans are bundled via Fontsource under the SIL Open Font License. Production builds include the runtime dependency and font notices in `notices.txt`.
