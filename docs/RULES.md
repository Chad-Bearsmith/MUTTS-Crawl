# Milestone 4 rules coverage

Crawl omits Skill Stunting. The generator also leaves out [Expertise] and indirect Expertise bindings because a GM would need to determine relevance and interpret the outcome. Keep the published reference and isolated tabletop calculations intact. Do not redistribute dedicated Expertise BP. Defer presentation and build tuning.

## Headless generation

Use Node 24 after `npm ci`. Run each command from the repository root.

```sh
npm run generate -- 30
npm run generate -- list
npm run generate -- 7 function.reaction trigger.on-attack opposition.defend range.self-only
npm run generate -- 42 --request '{"required":["function.reaction",{"id":"trigger.on-x","x":{"id":"restriction.use-n-x","x":"Boost"}},"effect.support","range.any"]}'
npm run generate -- 7 --loadout '[{"name":"Seed","required":["function.action","range.self",{"id":"boon.z-boon","z":"Glow"}]},{"name":"Burst","required":["function.action","damage.fire",{"id":"restriction.use-n-x","n":2,"x":"Glow"}]}]'
```

The first command rolls a six-purchase Flexible Basic PC. The second lists all IDs. A single request generates a candidate and fills missing variables. The last example builds an ordered set, carrying names and Boon sources forward. Use `purpose` to distinguish Skill, Flaw and Reward, `points` for a hard budget and `context` for encounter-specific names, conditions and possible compulsions. Use `uncredited` for the bound labels of Restrictions worth no BP. A custom Z has no intrinsic effect.

[Construction tests](../tests/construction.test.ts) generate and reprice candidates for **216 of 221** definitions. The five reference-only IDs cover the Expertise Function, Broad, Limited, Specific and No Stunt. Candidate generation tests structure, cost and variable domains. It does not certify every combination, determine whether a drawback matters in an encounter or admit arbitrary purchases into live play. The default starter uses a smaller pool. The command line does not change a saved duel.

## Character Creation and Enemies

The [designer’s R01 decision](../AGENTS.md) fills the unpublished values in SRD 33. [Package tests](../tests/packages.test.ts) pin each row individually. Basic through Legendary have Flexible and Well-Rounded character packages. Basic through Mythic have Foe, Elite and Boss packages. A Boss has the same budget as the next tier’s Foe.

```sh
npm run generate -- 42 --character 'Well-Rounded Heroic'
npm run generate -- 42 --enemy 'Mythic Boss'
npm run generate -- 42 --package '{"package":"Flexible Legendary","health":100,"skills":[{"name":"Flare","points":200,"required":["function.action","effect.attack","damage.fire","range.any"]}]}'
```

The first two commands spend the available non-Expertise BP. Every generated Enemy spends its full Flaw allowance. The third command prices a partial character plan. Inspect the ledger for unspent pools and each purchase’s funding. Character packages determine starting Wealth in a new session. Crawl still starts the player on Flexible Basic with no personal Flaws. A starting Independent Skill funds its own purchase separately.

## Headless encounters and sessions

Run `npm run simulate -- 0 500` for seeds 0–499 against all 12 Enemy packages. Omit the second number to reproduce a single seed. Add `--matrix` after the count to rotate through all six character packages and replay each command log after JSON serialization. The [simulation](../src/rules/simulation.ts) previews attacks, removal, recovery and Reactions through the same checks as a player. Its policy can spend AP on a scenario task. It accepts the offered consequence for test purposes. The command limit reports a failure without assigning a winner. This policy tests combat flow and does not evaluate build strength.

- [Combat](../src/rules/combat.ts) starts at Initiative. Use `setup` with a seed and Enemy package, or supply purchases, multiple Enemies, Environmental Zones and the IDs granted Surprise turns. `stepCombat` processes one input. `previewUse` checks a declaration without drawing dice. Save the inputs to reproduce even a pending choice with `replayCombat`. These headless commands are separate from Bellwater saves.
- [Encounter tests](../tests/encounters.test.ts) check Deployment, Surprise, Critical decisions, AP, movement, Control, Summon, Defeat and replay. [Autonomous N] first grants AP on the owner’s first Surprise or normal turn. An adjacent 1 AP move opens [On Move] when declared. If Immobile prevents all movement it resolves as a failure. [Runtime tests](../tests/runtime.test.ts) separately cover the 47 condition definitions and selected interactions.
- [Session tests](../tests/session.test.ts) carry Improvement marks and lasting consequences across encounters. Use `fight` with an explicit encounter and command history. Choose `townRest` at a town to clear party Damage and recover from Defeat without rolling. Rest preserves Flaws, earned marks, Wealth and consumed Rewards. Town placement and travel are outside this milestone.
- End a session with `endSession` and optional Training purchases. Choose a marked Skill with `improve`, then `upgrade` with up to one addition and one removal. [Rewards](../tests/rewards.test.ts) support Wealth, granted Skills, adding a Tag, [Transferable], [Attached To X], [N Uses] and [No Reset].
- Crawl omits Downtime Activities, Extended Downtime, Intervals, activity-based Learning, Endeavors and missed-rest Fatigue. The published text and isolated calculations remain available. Other Fatigue sources and Active Scenes still work.
- [Condition effects](../tests/condition-effects.test.ts) check each of the 47 published definitions for an observable change or Z dependency. [Triggered Flaws](../tests/triggered-flaws.test.ts) cover the 22 Flaw Tags, including activation, separate Inherited Magnitudes and Summon notices. [Timing tests](../tests/timing.test.ts) resolve a generated Reaction for each of the 20 Trigger Tags, and check a nested [Automatic] [Innate] loop. These cases test individual behaviors. They do not establish universal compatibility.

### Scenario inputs

- [Combat Objectives](../tests/objectives.test.ts) can require specific entities in a Combat Zone, keeping opponents out through a given round, clearing an Environmental Zone or spending AP at a location. Explicitly choose which Objectives end combat. Check the final Objective statuses separately from Defeat. A session can continue from either outcome.
- During an Active Scene, supply an Objective and Obstacles with a Difficulty and distinct outcomes. Each Untrained attempt changes the situation. Narrative completion is an explicit scenario decision and can bypass Obstacles. These attempts spend no Downtime Activity.
- [Independent purchases](../tests/session.test.ts) can be granted as a Reward with their own Flaws and purchases. Extra BP are available only at creation. [Shared Reward tests](../tests/rewards.test.ts) transfer ownership and attachments between parties, preserve the owner's counters and keep [Shared Only] inaccessible to the owner.

## Delays and Trigger Events

[Timing tests](../tests/timing.test.ts) cover target selection, removal, simultaneous events, Environmental Zones and generated dependencies. Headless starter seed 5 links a uniquely named Boon to a [Use N X] cost and a Reaction that matches any N for that Boon.

- With [Delay] or [Delayed N], set `deferTargets` before rolling to choose targets at release. Otherwise, movement does not invalidate locked targets. The Crawl designer ruled that if no legal target remains, end that use with no effect. Preserve costs and the original Critical result. An incorrect choice when a legal target exists leaves the decision pending.
- `encounter` starts inside a turn. Use `closeTurn`, `roundBoundary` and `openTurn` in Initiative order. Supply only granted Surprise turns and count former Initiative positions for removed casters as specified in the upstream review. Each Independent uses its owner’s turn count.
- A [Delayed N X] Bane or Boon already has a rolled Magnitude. If due on a withdrawn [Summon], suspend the application until it redeploys. Keep simultaneous applications available for ordering. Discard them on combat end. Switching [Activated] [Regenerate] on again grants no immediate healing.
- Inspect `windowFor` for required Reactions, outstanding Health and Stamina rolls and simultaneous effects. Call `resolveNext` on a pending entry, or `resume` for a voluntary release on the owner’s turn. Keep passing resolved frames until the prior window reopens. Orders, targets and Critical choices come from the player or simulation.
- Supply named Environmental Zones at encounter creation. Entry and exit cause no trigger. Recurring and Regenerate have their own Reaction windows. An [Interactable] zone is a single target for removal across all affected Combat Zones. Use `syncEnvironment` after externally changing positions.

## What is available

| Layer | Current scope | Verification |
| --- | --- | --- |
| Offline reference | All 22 chapters, 221 Tag definitions and 47 condition definitions in [SRD 33](../SOURCES.md). The Tag count includes variants with separate IDs for different uses. Chapter-only entries such as the Environmental Tag [Interactable] stay in their chapters. | Open the field guide and search by category or text. Run `node scripts/coverage.mjs > coverage.csv` for the ID inventory. The generation policy and Bellwater bindings are separate columns. |
| Pricing and structure | Fixed, inherent, integer and nested costs, Trigger cap, additional Damage, selected prerequisites and incompatibilities. | [Rules tests](../tests/rules.test.ts) quote one example per definition and check binding and timing cases. A price alone never admits a combination into generation. |
| Headless rules | Tests cover condition application, Static and cumulative Magnitudes, movement, targeting, multiple recipients, triggered events, Interpose, once-per-event checks, AP costs, Charge tracking, delayed declarations, Flaws, Environmental Zones, Expertise, Improvement, Training, town rest and transfers. | These are individual operations. Some take decisions, relevance, eligible entities, timing or event order as inputs. They still need integration and interaction tests. |
| Playable duel | Bellwater uses [Skill](../src/skills.ts) and [Independent Skill](../src/independent.ts) builders with a narrower list of combinations. [Generation](../src/generation.ts) independently revalidates purchases. | [Combat tests](../tests/milestone4.test.ts), [seeded generation](../tests/generation.test.ts) and [browser tests](../tests/play.spec.ts) exercise costs, legal orders, offline replay and decisions. |

## Playtest cases

- With **Roll builds**, try the [guide’s seeds](GUIDE.md#roll-builds). Check positions, pending Reactions, the current AP payer and the Flaw on each Independent Skill. [Starting build tests](../tests/starters.test.ts) validate and replay all three drafts on seeds 0–299.
- The duel resolves rolled [Move], [Remove Bane], [Recover], [Bolster], [Defend] and [Oppose] in supported combinations. Exercise [On Damage], [If Initial Success], [1 Free], [Innate], [Automatic], [Regenerate], [Boost Initiative], [Boost Health], [Boost Stamina], and Attack or Defend variants of Hinder, Misfortune and Fortune.
- [Headless resolution](../src/rules/resolution.ts) locks targets, a Damage choice and removal selections, then resolves one roll per use with per-target adjustments. [Interaction tests](../tests/resolution.test.ts) cover multiple targets, nested Support, [Multiremoval], [Explosive N], movement, and delayed cumulative conditions. Callers supply rolls, timing, legal choices and ordering. These general interactions are still separate from Bellwater’s supported combinations.

## Scope of verification

- [Package integration](../tests/package-coverage.test.ts) installs every enabled ID in a funded character build or Reward, deploys the party and replays that deployment. [Execution tests](../tests/tag-execution.test.ts) check targeting, all ten Damage Tags, exact ranges, wound and status requirements, Opposition, removal, activation and R26 Permanent Magnitudes. The separate tests above exercise conditions, Flaws and trigger timing.
- A successful deployment does not prove an arbitrary combination has a meaningful use. Check each generated scenario for prerequisites, eligibility, legal decisions, resource sources, timing and replay. Keep the Bellwater catalog separate from these headless checks.
- A scenario must supply facts such as relevant Difficulty, permitted narrative outcomes, valid instructions for [Compel], meaningful Restriction credits and any alternate Enemy Defeat decision. The engine does not infer those facts from names or descriptions.
