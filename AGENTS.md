# Working on MUTTS Crawl

Develop only in [MUTTS-Crawl](https://github.com/Chad-Bearsmith/MUTTS-Crawl). Keep it public-ready, standalone, and independently buildable, testable, deployable, and playable. Read the [plan](docs/PLAN.md) for scope, milestones and open decisions.

## Rules authority and baseline

[MUTTS-Companion](https://github.com/Chad-Bearsmith/MUTTS-Companion) is permanently **read-only**. Retrieve only the files needed for the mechanic at hand. Never require a sibling checkout or fetch upstream at build, test, or play time.

Baseline commit [`7db8e63495efafc6c5b2bfd81c9679eb4d54daff`](https://github.com/Chad-Bearsmith/MUTTS-Companion/tree/7db8e63495efafc6c5b2bfd81c9679eb4d54daff) includes Companion v.138, Foundry 0.15.156 and published SRD edition 33, content version `1.1.33`, rules revision `sha256:52c6fb063d50fb9e1806075452a8fe4168e3aa79634e9a58982a9652680da101`.

Use paths below at that commit. For raw files use `https://raw.githubusercontent.com/Chad-Bearsmith/MUTTS-Companion/<commit>/<path>`.

- Consult the published SRD in `packages/data/releases/srd.json`, the rulebook in `docs/RULES.md`, the Tag Library in `docs/TAG_LIBRARY.md` and `packages/data/`, and confirmed designer decisions in `docs/RULES_REVIEW.md`. Distinguish rulings from open questions and editor conventions.
- Check `packages/data/index.ts` and `packages/data/rulebook.ts` for release overrides. Review relevant code and tests in `packages/core/`, `apps/companion/` and `apps/foundry/` as evidence. Software behavior alone cannot settle a rule.
- The MUTTS owner has authorized reuse of relevant Companion and Foundry code, data and tests in Crawl. Reuse verified material where practical. Preserve attribution, license, upstream path, revision and local changes. Follow CC BY-NC-SA 4.0 for rules adaptations. Cite the source section or ruling in each mechanic's tests.
- Before advancing the pin, compare affected text, rulings, definitions and implementations. Revalidate generated builds, replays and save compatibility, document revision changes and run regression tests. Update the pin and affected local snapshots together. Never auto-track `main`.

## Designer decisions for Crawl

- Use only published Basic budgets. Keep Heroic and Legendary PC packages and Heroic, Legendary and Mythic Enemy tiers unavailable until the SRD publishes their budgets. Review the new values before adopting a revised pin.
- Start each PC with six 100 BP Skills, 600 Skill BP total, a separate 100 Universal BP pool and no personal Flaws. Require reliable Damage and a way to survive. Reject functionally redundant attacks, unreachable triggers, missing prerequisites and ineffective purchases. Aim for 100 BP on other generated non-passive Skills unless meaningful Restrictions compensate for lower totals.
- Make [Independent] Skills rare. A starting one occupies one purchase and takes 100 Flaw Points of its own, funding its own 100 BP Skill within the SRD cap. Never credit this to Rowan.
- Keep [Expertise], its three scope Tags, and indirect Expertise bindings out of Crawl generation. They require GM adjudication. Preserve them in the upstream reference. Exclude Skill Stunting and omit [No Stunt] from generated Rewards. Keep the original reference intact.
- Do not grant [Autonomous N] AP during the Deployment Round. Grant N at the beginning of the owner’s first Surprise or normal turn. Apply the normal once-per-turn grant on subsequent turns, recovery or deployment during the owner’s turn.
- Open [On Move] on declaration of an unrolled 1 AP move. If Immobile fully prevents it, the move resolves as a failure for [If Failure]. Keep the AP spent.
- Resolve Initiative ties by Skill Total first. If still tied, use a seeded random draw.
- Verify affordability before rolling. Determine Critical effects before paying Skill costs immediately afterward (SRD, *Skill Costs*). Apply any specified Critical Failure consequence. Otherwise, use the AP that will remain after the Skill cost to choose exactly one consequence. Lose 1 AP if any will remain, or suffer Disadvantage on the next Skill Roll if none will remain.
- A delayed Skill that comes due with no legal target ends with no effect. Preserve all paid costs and the original Critical result. Reject a mistaken selection without discarding the use when a legal choice exists.
- A `[Defend]` declared after the triggering event resolves has no effect on that event. Preserve the post-resolution window for eligible Reactions. Resolve any other effects of a combined Skill under their own rules.
- Crawl is a roguelite. On each player Defeat, offer **Death or Consequence** regardless of Damage. Show the exact consequence and its effects before the decision. Persist the pending offer across reloads. Confirm Death before ending the run or apply the chosen consequence once. Keep recovery from Defeated separate. In this sandbox, accepting a Flaw ends the duel and shows the surviving build. Do not automatically start another encounter.
- Complete the first setting before adding others. Aim for playful, kitchen-sink JRPG fantasy. Mix magic, odd machinery, eccentric monsters and surprising evolutions. Give each region its own internal logic and let its inhabitants take the weirdness seriously. Keep setting content separate from shared MUTTS rules and generation logic. Defer a setting picker until additional settings are requested.

## Design constraints

- Preserve MUTTS terminology and descriptive design. Everything is a Skill. No classes, character levels, fixed Skill trees or mandatory equipment slots. Appearance grants no mechanics.
- Use the same rules for players, Enemies, bosses and Independent Skills, including explicit exceptions. Use the term Independent Skill consistently. Taming, summoning and constructs use Independent Skills. They are purchased parts of the build. Never add a separate roster picker. Only offer deployment choices authorized by Tags such as [Summon]. `[Autonomous N]` is optional. Combat uses abstract Combat Zones.
- Keep resolution headless and seeded. Players and AI use the same legal actions. Pause for player choices, including optional Reactions. Generate only combinations the supported mechanics registry can validate, price and resolve completely.
- Never invent, simplify, reinterpret or rebalance MUTTS. Document conflicts and unresolved decisions, keep affected combinations out of procedural generation and continue independent work. Obtain approval for rules changes, significant gameplay decisions, major architectural deviations or changed requirements. Make routine engineering, interface and art choices independently.

- Prioritize the headless rules engine and full Tag construction in Milestone 4. Track the entire pinned inventory, including reference-only, GM, narrative and multiplayer rules. Use the [construction tests](tests/construction.test.ts) to check generation separately from [runtime cases](tests/runtime.test.ts). Keep unsupported combinations out of live play. Keep executable cases, isolated calculations and reference text distinguishable. Test before proposing exclusions. Obtain designer approval for any exclusions, substitutions or unresolved rulings. Defer UI and build refinement until that review. See [coverage](docs/RULES.md).
- Print each Skill's ordered bracketed Tags. Give its name a tooltip summarizing all applied Tags and each Tag an individual rules tooltip. Support keyboard, mouse and touch inspection without declaring the Skill. Keep costs and temporary penalties visible.

## Delivery

Work directly on `main` in MUTTS-Crawl. Do not create other branches. Push every playtest to `main` and publish it to [GitHub Pages](https://chad-bearsmith.github.io/MUTTS-Crawl/). Verify the Actions result and the live build. Deploy only production files.

Use the commands in the [sandbox guide](docs/GUIDE.md). Run `npm run check`, `npm test`, `npm run build` and `npm run test:browser` for the playable slice. Keep the save revision in sync with replay behavior. Generated saves replay from seed, draft choice and generator version. Support only the current save revision. Retire obsolete generator and command paths. Reject incompatible imports and start fresh when an older local save is detected. Keep generation and combat randomness separate.

Work in small playable slices. Fix correctness and usability problems immediately. Defer tuning until the mechanics and play contexts relevant to that decision are available. Revisit earlier conclusions when coverage changes. Create original pixel art, animation, interface, effects, music and sound alongside gameplay. Use the approved [classic 2D direction](docs/VISUAL-REVIEW.md) from Option A as the production reference. Keep scenery, actors and controls separate. Check both crowded zones and long Skill lists. Do not ship mock-ups or use other earlier concepts, asset packs, third-party game art or MUTTS Pixel Generator. Ship local assets. Core play must work offline after caching, without accounts, backend services, paid APIs or runtime AI.

Test changes with focused rules cases, reproducible simulations and browser play where applicable. Inspect real desktop and mobile screenshots, keyboard and touch interaction, and mechanical feedback. Protect versioned saves across updates. Report actual checks, seeds for failures, and untested areas. Keep the main README brief like MUTTS Companion. Include the current build, a one-sentence description and links to play and the guide. Keep controls, setup and release instructions in the guide.
