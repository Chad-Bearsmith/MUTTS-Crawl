# Milestone 4 rules coverage

Crawl omits Skill Stunting. The generator also leaves out [Expertise] and indirect Expertise bindings because a GM would need to determine relevance and interpret the outcome. Keep the published reference and isolated tabletop calculations intact. Do not redistribute dedicated Expertise BP. Defer presentation and build tuning.

## Current SRD

[Build Review 58](BUILD-REVIEW-58.md) adopts [SRD 42](../SOURCES.md). Apply ×5 to current effective Health, including an Independent’s body. Evaluate Wounded percentages against the resulting Defeat Threshold. A resolved Reaction condition tests only effects associated with its matching Trigger Tags and, where applicable, the selected recipient. The game resolves [Automatic] movement and Critical outcomes. See [the focused cases](../tests/review58.test.ts).

## Headless generation

Use Node 24 after `npm ci`. Run each command from the repository root.

```sh
npm run generate -- 30
npm run generate -- list
npm run generate -- 7 function.reaction trigger.on-attack opposition.defend range.self-only
npm run generate -- 42 --request '{"required":["function.reaction",{"id":"trigger.on-x","x":{"id":"restriction.use-n-x","x":"Boost"}},"effect.support","range.any"]}'
npm run generate -- 7 --loadout '[{"name":"Seed","required":["function.action","range.self",{"id":"boon.z-boon","z":"Glow"}]},{"name":"Burst","required":["function.action","damage.fire",{"id":"restriction.use-n-x","n":2,"x":"Glow"}]}]'
```

The first command rolls a six-purchase Flexible Basic PC. The second lists all IDs. A single request generates a candidate and fills missing variables. The last example builds an ordered set, carrying names and Boon sources forward. Use `purpose` to distinguish Skill, Flaw and Reward, `points` for a hard budget and `context` for encounter-specific names and conditions. Use `uncredited` for the bound labels of Restrictions worth no BP. A custom Z has no intrinsic effect.

[Construction tests](../tests/construction.test.ts) generate and reprice candidates for **213 of 221** definitions. The exclusions are the Expertise Function, Broad, Limited, Specific, No Stunt, Reduce Fatigue, Amplify Fatigue and the legacy generic Compel. Candidate generation tests structure, cost and variable domains. It does not certify every combination, determine whether a drawback matters in an encounter or admit arbitrary purchases into live play. The default starter uses a smaller pool. The command line does not change a saved duel.

## Character Creation and Enemies

The [designer’s R01 decision](../AGENTS.md) fills the unpublished values in SRD 35. [Package tests](../tests/packages.test.ts) pin each row individually. Basic through Legendary have Flexible and Well-Rounded character packages. Basic through Mythic have Foe, Elite and Boss packages. A Boss has the same budget as the next tier’s Foe.

```sh
npm run generate -- 42 --character 'Well-Rounded Heroic'
npm run generate -- 42 --enemy 'Mythic Boss'
npm run generate -- 42 --package '{"package":"Flexible Legendary","health":100,"skills":[{"name":"Flare","points":200,"required":["function.action","effect.attack","damage.fire","range.any"]}]}'
```

The first two commands spend the available non-Expertise BP. Every generated Enemy spends its full Flaw allowance. The third command prices a partial character plan. Inspect the ledger for unspent pools and each purchase’s funding. Character packages determine starting Wealth for a new party. Crawl still starts the player on Flexible Basic with no personal Flaws. A starting Independent Skill funds its own purchase separately.

## Headless encounters and progression

Run `npm run simulate -- 0 500` for seeds 0–499 against all 12 Enemy packages. Omit the second number to reproduce a single seed. Add `--matrix` after the count to rotate through all six character packages and replay each command log after JSON serialization. The [simulation](../src/rules/simulation.ts) previews attacks, removal, recovery and Reactions through the same checks as a player. Its policy can spend AP on a scenario task. It accepts the offered consequence for test purposes. The command limit reports a failure without assigning a winner. This policy tests combat flow and does not evaluate build strength.

- [Combat](../src/rules/combat.ts) starts at Initiative. Use `setup` with a seed and Enemy package, or supply purchases, multiple Enemies and Environmental Zones. Crawl uses an unnumbered **Deployment Round** (internal round 0), then **Round 1** in Initiative order. There is no Surprise Round. Each round ends once. A Deployment Skill can resolve at the deployment boundary, and its cooldown counts from that boundary. `stepCombat` processes one input. `previewUse` checks a declaration without drawing dice. Save the inputs to reproduce even a pending choice with `replayCombat`. These headless commands are separate from Bellwater saves.
- [Encounter tests](../tests/encounters.test.ts) check Deployment, Initiative, Critical decisions, AP, movement, Control, Summon, Defeat and replay. [Autonomous N] first grants AP on the owner’s first turn in Round 1. An adjacent 1 AP move opens [On Move] when declared. If Immobile prevents all movement it resolves as a failure. [Runtime tests](../tests/runtime.test.ts) separately cover the 47 condition definitions and selected interactions.
- [Party tests](../tests/progression.test.ts) use `fight` with an encounter and commands. Carry marks and lasting consequences between fights. Town Rest fully restores the party. Only after a successful dungeon clear and return, choose purchases with `training`, then `improve` each marked Skill once. Training is optional. Upgrade by choosing one offered index with `add`, optionally removing one binding by index, or omitting both. A rejected choice preserves the roll and offers. Health and Stamina share one combined Training fee and mark. Choose one for Improvement. Neither takes Tags.
- [Fusion](../tests/fusion.test.ts) charges five times the primary Skill’s Training cost and grants an Upgrade. Calculate BP as `ceil((primary + secondary) / 2) + 25`. Require a BP increase. Keep the primary’s Tags unless the player changes them during the Upgrade. Exclude Flaws, Universal Skills, inherited copies and any purchase bearing a Reward Tag. A granted Skill without Reward Tags can fuse.
- For two Independents, call [fusionQuote](../src/rules/progression.ts) to inspect each cost, resulting BP, lost Skills and Flaws, and preserved equipment. Pass `pairs` with one-to-one primary and secondary Skill names. Use an explicit empty array to pair none. Sum the fivefold fees across all primaries. Resolve the main Upgrade and then each pair’s Upgrade in the selected order. Keep the primary’s Flaws and unpaired Skills. Discard unpaired secondary Skills except equipment and its attachments.
- [Journey Reward choices](BUILD-REVIEW-10.md) use one victory roll. `reward` accepts or declines. A chosen `recipient` is the owner Skill name of an offered Independent. `alternate: true` selects its other preview. A funded additional Damage type grants 5 BP. Every non-Universal Improvement or Fusion Upgrade offers three distinct legal Crawl Tags when available, or all legal choices if fewer. Skill strength affects priority only. For exchanges, check `pending.exchanges?.[add]` and include the displayed removal when required. The [growth tests](../tests/growth.test.ts) exercise all 12 tier budgets, alternate grants, equipment, replay and per-use Damage choices.
- [Rewards and equipment](../tests/rewards.test.ts) cover Wealth, Tags, rare Skill grants, buying and selling, [Transferable], [Attached To X], [N Uses] and [No Reset]. Use `rollReward` with ordinary Wealth or Tag entries. A new Skill requires a separate rare slot and explicit frequency. All [N Uses] Rewards have [No Improvement]. They cannot be marked, Trained or fused. Both shops charge twice the progressive Learning Cost per purchase. Resale pays a quarter after adjusting for Uses, rounded up. Selling equipment also removes attached Skills.
- [Downtime tests](../tests/downtime.test.ts) cover three scenes per visit, separate Rest and Recovery choices, timing, restrictions, costs, paired Universal marks and Defeat. [Journey](../src/journey/journey.ts) gates Training and Improvement. The isolated party commands below test the underlying calculations.
- Crawl omits narrative rules, Difficulty, alternate Enemy Defeat, Group, Assisting and Opposed rolls, multiplayer rules, Intervals, Learning and all Fatigue mechanics. This includes direct and nested Tags, Environmental Zones and Rest. Isolated [tabletop examples](../tests/tabletop.ts) check the published baseline outside the game.
- [Condition effects](../tests/condition-effects.test.ts) check each of the 47 published definitions for an observable change or Z dependency. [Triggered Flaws](../tests/triggered-flaws.test.ts) cover the 22 Flaw Tags, including activation, separate Inherited Magnitudes and Summon notices. [Timing tests](../tests/timing.test.ts) resolve a generated Reaction for each of the 20 Trigger Tags, and check a nested [Automatic] [Innate] loop. These cases test individual behaviors. They do not establish universal compatibility.

### Reproduce Training or Fusion

```sh
npm run generate -- 0 --progress '[{"type":"training","train":[{"name":"Starfall"}]},{"type":"improve","skill":{"name":"Starfall"}}]'
npm run generate -- 0 --progress '[{"type":"fuse","primary":{"name":"Starfall"},"secondary":{"name":"Briar Echo"}},{"type":"upgrade","add":0}]'
```

Inspect `pending.choices` before including the final Upgrade. Indices start at zero. These headless operations do not change Bellwater saves. The [Journey playtest](GUIDE.md#journey) exposes progression and a town market. World placement belongs to a later milestone. Live additions use the encounter interface subset in `liveAddition`. Other legal purchases remain available to the headless compiler.

### Scenario inputs

- [Combat Objectives](../tests/objectives.test.ts) can require specific entities in a Combat Zone, keeping opponents out through a given round, clearing an Environmental Zone or spending AP at a location. Explicitly choose which Objectives end combat. Check the final Objective statuses separately from Defeat. A session can continue from either outcome.
- New purchases use [Compel X] for 20 BP. X is narrative only, so [Compel Kneel] and [Compel Sing] apply the same condition. Old saves replay historical [Compel] at its original 40 BP. Both spend 1 AP before actions on the affected turn. Pay once even with several compulsions. Reduce applicable Magnitudes on payment. If both an Independent and its owner can pay, choose the payer. No GM instructions or actions are generated.
- [Independent purchases](../tests/progression.test.ts) can be granted as a Reward with their own Flaws and purchases. Extra BP are available only at creation. [Shared Reward tests](../tests/rewards.test.ts) transfer ownership and attachments between parties, preserve the owner's counters and keep [Shared Only] inaccessible to the owner.

## Earned Tags

[Build Review 26](BUILD-REVIEW-26.md) applies the SRD 38 mandatory Tag exception to Improvement and Fusion. The designer extended it to Tag Rewards with separate funding for each required addition. The current Tag data follows SRD 42.

## Delays and Trigger Events

[Hinder] and [Misfortune] are eligible for both Attack Tag rewards and upgrades at 40 BP each. Players may also take [Unlucky] as an optional Tag Reward or Upgrade. In starting and Enemy Builds, reserve it for thematic designs with a reliable alternative.

**Crawl designer ruling on Remove.** Use the legal recipients and explicit Restrictions of the Skill. A missing eligible Bane or Boon leaves that Remove without an effect. Resolve all other effects, including Move and Damage, and charge costs normally. [Remove X] automatically selects its named eligible condition once per recipient. [Remove], [Remove Bane] and [Remove Boon] permit zero selections even with eligible matches unless the Skill is [Automatic]. Choose any legal subset within the purchased capacity before rolling. Under SRD 40–41, [Automatic] takes every eligible target and every eligible match immediately, including on [Delayed N]. Only selected Banes are ignored by the roll. Delayed Skills lock the removal selections alongside the targets. Declare the timing before rolling. When deferring targets and selections, check matches at release and keep the initial roll’s penalties and Disadvantage. A missing match never counts as losing a legal recipient. See the [resolution](../tests/resolution.test.ts), [timing](../tests/timing.test.ts) and [playtest](../tests/expeditions.test.ts) cases.

[Timing tests](../tests/timing.test.ts) cover target selection, removal, simultaneous events, Environmental Zones and generated dependencies. Headless starter seed 5 links a uniquely named Boon to a [Use N X] cost and a Reaction that matches any N for that Boon.

- With [Delay] or [Delayed N], set `deferTargets` before rolling to choose targets at release. Otherwise, movement does not invalidate locked targets. The Crawl designer ruled that if no legal target remains, end that use with no effect. Preserve costs and the original Critical result. An incorrect choice when a legal target exists leaves the decision pending.
- `encounter` starts inside a turn. Use `closeTurn`, `roundBoundary` and `openTurn` in Initiative order. Count former Initiative positions for removed casters as specified in the upstream review. Each Independent uses its owner’s turn count.
- A [Delayed N X] Bane or Boon already has a rolled Magnitude. If due on a withdrawn [Summon], suspend the application until it redeploys. Keep simultaneous applications available for ordering. Discard them on combat end. Switching [Activated] [Regenerate] on again grants no immediate healing.
- Inspect `windowFor` for required Reactions, outstanding Health and Stamina rolls and simultaneous effects. Call `resolveNext` on a pending entry, or `resume` for a voluntary release on the owner’s turn. Keep passing resolved frames until the prior window reopens. Orders, targets and Critical choices come from the player or simulation.
- Supply named Environmental Zones at encounter creation. Entry and exit cause no trigger. Recurring and Regenerate have their own Reaction windows. An [Interactable] zone is a single target for removal across all affected Combat Zones. Use `syncEnvironment` after externally changing positions.

## What is available

| Layer | Current scope | Verification |
| --- | --- | --- |
| Offline reference | All 22 chapters, 221 Tag definitions and 47 condition definitions in [SRD 42](../SOURCES.md). The Tag count includes variants with separate IDs for different uses. Chapter-only entries such as the Environmental Tag [Interactable] stay in their chapters. | Open the field guide and search by category or text. Run `node scripts/coverage.mjs > coverage.csv` for the ID inventory. The generation policy and Bellwater bindings are separate columns. |
| Pricing and structure | Fixed, inherent, integer and nested costs, Trigger cap, additional Damage, selected prerequisites and incompatibilities. | [Rules tests](../tests/rules.test.ts) quote one example per definition and check binding and timing cases. A price alone never admits a combination into generation. |
| Headless rules | Tests cover condition application, Static and cumulative Magnitudes, movement, targeting, multiple recipients, triggered events, Interpose, once-per-event checks, AP costs, Charge tracking, delayed declarations, Flaws, Environmental Zones, Improvement, Training, town rest and transfers. | These are individual operations. Some take decisions, relevance, eligible entities, timing or event order as inputs. They still need integration and interaction tests. |
| Playable duel | Bellwater uses [Skill](../src/skills.ts) and [Independent Skill](../src/independent.ts) builders with a narrower list of combinations. [Generation](../src/generation.ts) independently revalidates purchases. | [Combat tests](../tests/milestone4.test.ts), [seeded generation](../tests/generation.test.ts) and [browser tests](../tests/play.spec.ts) exercise costs, legal orders, offline replay and decisions. |

## Playtest cases

- With **Roll Builds**, try the [guide’s seeds](GUIDE.md#roll-builds). Check positions, pending Reactions, the current AP payer and the Flaw on each Independent Skill. [Starting build tests](../tests/starters.test.ts) validate and replay all three drafts on seeds 0–299.
- The duel resolves rolled [Move], [Remove Bane], [Recover], [Bolster], [Defend] and [Oppose] in supported combinations. Exercise [On Damage], [If Initial Success], [1 Free], [Innate], [Automatic], [Regenerate], [Boost Initiative], [Boost Health], [Boost Stamina], and Attack or Defend variants of Hinder, Misfortune and Fortune.
- [Headless resolution](../src/rules/resolution.ts) locks targets, a Damage choice and removal selections, then resolves one roll per use with per-target adjustments. [Interaction tests](../tests/resolution.test.ts) cover multiple targets, nested Support, [Multiremoval], [Explosive N], movement, and delayed cumulative conditions. Callers supply rolls, timing, legal choices and ordering. These general interactions are still separate from Bellwater’s supported combinations.

## Scope of verification

- [Package integration](../tests/package-coverage.test.ts) installs every enabled ID in a funded character build or Reward, runs a complete battle and replays the serialized commands. [Execution tests](../tests/tag-execution.test.ts) check targeting, all ten Damage Tags, exact ranges, wound and status requirements, Opposition, removal, activation and R26 Permanent Magnitudes. The separate tests above exercise conditions, Flaws and trigger timing.
- A full battle can end without using a particular Skill. These tests do not prove arbitrary combinations are useful or compatible. Check each generated scenario for prerequisites, eligibility, legal decisions, resource sources, timing and replay. Keep the Bellwater catalog separate from these headless checks.
- Scenario data supplies mechanical facts such as the Environmental Zones, Objectives, meaningful Restriction credits and Reward opportunities. No text interpretation or GM decisions are required during play.
