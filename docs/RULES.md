# Milestone 4 rules coverage

The target is the **entire published MUTTS system**. Nothing has been removed for setting, narrative, GM or player-count reasons. Keep the UI and build review on hold until completion, playtesting and the designer’s suitability review.

## What is available

| Layer | Current scope | Verification |
| --- | --- | --- |
| Offline reference | All 22 chapters, 221 Tag definitions and 47 condition definitions in [SRD 33](../SOURCES.md). The Tag count includes variants with separate IDs for different uses. Chapter-only entries such as the Environmental Tag [Interactable] stay in their chapters. | Open the field guide and search by category or text. Run `node scripts/coverage.mjs > coverage.csv` for the ID inventory. The binding column shows local catalog names only. |
| Pricing and structure | Fixed, inherent, integer and nested costs, Trigger cap, additional Damage, selected prerequisites and incompatibilities. | [Rules tests](../tests/rules.test.ts) quote one example per definition and check binding and timing cases. A price alone never admits a combination into generation. |
| Headless rules | Tests cover condition application, Static and cumulative Magnitudes, movement, targeting, multiple recipients, triggered events, Interpose, once-per-event checks, AP costs, Charge tracking, delayed declarations, Flaws, Environmental Zones, Expertise, Improvement, Training, Learning, Rest, Downtime and transfers. | These are individual operations. Some take decisions, relevance, eligible entities, timing or event order as inputs. They still need integration and interaction tests. |
| Playable duel | Bellwater uses [Skill](../src/skills.ts) and [Independent Skill](../src/independent.ts) builders with a narrower list of combinations. [Generation](../src/generation.ts) independently revalidates purchases. | [Combat tests](../tests/milestone4.test.ts), [seeded generation](../tests/generation.test.ts) and [browser tests](../tests/play.spec.ts) exercise costs, legal orders, offline replay and decisions. |

## Playtest cases

- Use **Roll builds**, seed **7**, first draft, Zone II. Inspect Dream Gale, [Hinder Attack] and [3 Charges]. A failed roll spends a use. Check Cog’s AP payer and [Anchored].
- Use seed **23**, third draft. Inspect the Static Boon and the [Bolster] Action. Seed **34**, third draft, reaches a nested [On Defend] decision after 21 simulated commands. Using Glass Lance before resolution and passing produce different results. A late declaration spends AP without changing the completed Defend.
- In a fixed duel use **Stunt** on Strike outside its normal zone. [Any] applies a 35-point penalty for one roll. Bellwater currently offers one added Tag on supported attacks.
- In the 1,200 BP example, Pip, Cog and Glim are already purchased. Only Glim has [Summon]. Older selections migrate to the saved build.

## Remaining implementation and decision checks

1. Connect general declarations to the duel. Cover multiple targets and selections, mixed Effects, choice of Damage, effect ordering, AP splits, [Automatic], [Innate], activation, delay, all legal Skill Stunts and arbitrary Reaction chains. Verify per-event ledgers, termination, saves and AI.
2. Connect the remaining conditions to turn, deployment, control and recovery decisions. Include environmental sources, recurring effects, stacking, [Reset], [Revive], [Shared], [Inherited] and removal. Exercise each in context before the generator uses it.
3. Test the remaining SRD procedures in their play contexts, including full character and Enemy creation, Surprise turns, scene and session transitions, objectives, obstacles, advancement, rewards and lasting consequences.
4. Identify cases needing judgment, including narrative consequences, free-form compulsions, relevance, Difficulty, meaningful Restriction credits and group choices. Preserve the published text and collect examples for review. Do not silently substitute random outcomes or drop a rule. The deployment grant question remains in the [plan](PLAN.md#designer-decisions-and-open-proposals).

A mechanic is ready for generation when its binding, cost, prerequisites, decisions, execution, reset timing, feedback, replay and tests all work together. Record evidence for any proposed exclusion before revisiting presentation and build design.

## Unpublished values

Edition 33 supplies Flexible Basic, Well-Rounded Basic and the Basic Foe, Elite and Boss budgets. It prints `XXX` for the Heroic and Legendary character packages and Heroic, Legendary and Mythic Enemy budgets. R01 identifies the gap. Keep those packages unpriced pending published values or a designer ruling.
