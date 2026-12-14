# MUTTS Crawl development plan

Bellwater currently supports a seeded duel with fixed or generated builds. [Milestone 3.5](VISUAL-REVIEW.md) reviews how the player sees and controls those builds before wider Tag coverage. Keep the duel as a fast way to reproduce rules and generation problems as the game grows.

## Proposed milestones

| Milestone | Playable result | Decision point |
| --- | --- | --- |
| 1 · Combat sandbox | Playable. Fight across five Combat Zones, react, resolve Defeat and replay a seed offline. | Preserve the approved duel rulings below. |
| 2 · Independent Skills | Playable. Command multiple Independents and choose a legal AP payer. | Resolve the open deployment ruling before relying on it in new mechanics. |
| 3 · Procedural builds | First slice playable. [Roll builds](GUIDE.md#roll-builds) composes and validates three parties against one seeded Foe. | Treat draft sizes, purchase patterns and encounter difficulty as provisional. |
| 3.5 · Visual identity and UI/UX | First pass playable. Compare the fixed party, generated Skills and target selection on desktop and phone. | Review the [presentation findings](VISUAL-REVIEW.md) and test touch comfort and combat feedback before adding more controls. |
| 4 · Broader MUTTS combat | Play duels with meaningful Restrictions, more Effects, Banes, Boons, Passives and interacting Reactions, added in small batches. | Start with a Restriction whose cost, use limits and reset timing can be verified. Resolve ambiguous rulings before enabling affected combinations. |
| 5 · Procedural encounters | Face varied enemy groups, bosses and objectives. The same monster art can present different tactics. | Compare party options and identify missing mechanics. Record balance observations for later. |
| 6 · Progression and evolution | Carry a build through linked fights, choose rewards, improve Skills and acquire Independents through taming. | Agree on acquisition, evolution choices and recovery after Consequence before they affect a later fight. |
| 7 · Dungeon runs | Choose routes through hazards, encounters and rewards. Save, resume and finish an expedition. | Decide run endings, retreat and what persists after Death. Test reward pacing and recovery over a run. |
| 8 · Fantasy world | Travel between settlements, wilderness and dungeons. Customize appearance independently of Skills. | Review the first setting’s scope, noncombat play and the role of meta-progression. |
| 9 · Build and run refinement | Replay complete expeditions with different builds and viable routes. | Review BP allocation, companion tradeoffs, synergy, encounter difficulty, reward frequency and progression pacing together. |
| 10 · First setting release | Play from a fresh install through a complete run on desktop and mobile, including offline play and updates. | Verify coverage, saves, accessibility, performance, art and audio. Review remaining gaps before release. |

## When to refine

- **Every milestone.** Fix incorrect rules, invalid generation, stalls, broken saves and unclear controls immediately. Add original art and feedback alongside each playable feature. Verify each new mechanic through headless tests and actual play before generation can use it.
- **As each system becomes playable.** Decide only what its next playable slice requires. Seek designer approval for substantial gameplay choices. Keep reversible defaults provisional. Extend the registry throughout development, including exploration and advancement rules when their systems arrive.
- **Before adopting tuning decisions.** Check that the mechanics capable of changing the decision are implemented and tested. For party spending, that includes meaningful Restrictions, alternatives to direct Damage, Independent interactions and ways to acquire or evolve Skills. Compare matched opponents across seeds, different encounters and complete runs with human playtests and simulations. Defer a decision if a relevant gap remains. Unrelated Tags can follow their own schedule.
- **After coverage changes.** Recheck affected decisions and saved seeds. Tune Crawl’s generation and encounter choices within the published rules. Changes to MUTTS itself require designer approval.

### Deferred example · 100 BP and two companions

Aim for at least 100 BP per generated non-passive Skill within the applicable limits. Allow lower spending when meaningful Restrictions compensate for the lost Skill Total. At Basic, two Rowan attacks, three Defends, two Independent bodies and two companion attacks at 100 BP each would cost 900 BP against a 600 BP budget. Keep the tradeoff open for Milestone 9.

In a trial on seeds 0–299, the unchanged two-companion party won 5 of 300 AI duels against newly generated Foes, down from 95 in v0.3.0. The Foes’ Skills changed along with spending. Hold opponents fixed when testing the effect of party allocation.

## First setting · Kitchen-sink JRPG fantasy

Give each place a familiar purpose and a strange way of fulfilling it. A town hires lantern frogs as streetlights. A railway runs on bottled thunderstorms. Leave room for quiet discoveries and real danger alongside the absurdity.

Let evolution surprise the player. One lantern frog might grow into a walking lighthouse, another into a tiny glass moon orbited by moths. Treat these as visual ideas. The same form can support different builds, and every mechanical change must follow approved MUTTS rules.

Keep names, descriptions, encounter themes, art and sound references together in a small fantasy content catalog. Keep Tag execution, BP validation and procedural composition shared. Record the setting ID and content revision in saves and replays. Finish this setting before adding others or a selection screen.

## Rules and upstream reuse

Use the [pinned baseline and update procedure](../AGENTS.md). Companion and Foundry already use TypeScript, Vite and Node tests. Their private workspace packages include sheet editing, manual adjudication and platform dependencies. Keep Crawl in one project.

| Upstream evidence | First use in Crawl |
| --- | --- |
| `packages/data/index.ts`, `packages/data/tags/*.json` and `packages/data/releases/srd.json` | Snapshot selected published definitions with IDs, costs, parameters and rules text. Apply the release edits and deletions used by `publishedCore`. The base manifest alone reports an older version. |
| `packages/core/src/library/build-cost.ts`, `packages/core/src/library/skill-totals.ts`, `packages/core/src/domain/play.ts` and `packages/core/tests/skill-totals.test.ts` | Verify pricing, thresholds and Defeated state against the SRD and R03/R09/R14. Reject unresolved costs or approvals. |
| `apps/foundry/src/dice.ts` and `apps/foundry/tests/dice.test.ts` | Check digit reversal, signed Initiative, Criticals and Stamina AP boundaries. Handle consequences such as next-roll Disadvantage in the combat engine. |
| `apps/companion/src/app/CombatRow.tsx` and `apps/companion/tests/browser/shared-combat.spec.ts` | Use threshold visibility and paid Skill scenarios as browser test references. Crawl must resolve changes without a human tracker. |

The owner approved reuse of relevant upstream software, data and tests. Check each imported definition against its chapter and confirmed rulings.

### [SRD 28 to 33 review](https://github.com/Chad-Bearsmith/MUTTS-Companion/compare/f69a632087454d4634f606f76ff2cc032eef2734...7db8e63495efafc6c5b2bfd81c9679eb4d54daff)

The three duel examples retain their costs and Skill Totals. Test payment and resolution now. Test recovery when combat can continue after Defeat.

- **Skill Costs.** Check all costs before rolling, even if a Critical might waive them. Determine Critical effects, then immediately pay the applicable costs on success or failure unless specified otherwise. See Foundry’s `src/payment.js` and `tests/combat-payment.test.mjs`.
- **Resolution.** Already rolled Skills still resolve if their initiator becomes Defeated or leaves combat. Clear unresolved Skills and effects at combat or scene end.
- **Recovery.** Recovery through zero Damage Value requires a positive Defeat Threshold and no recovery lock. Resuming a turn allows a Stamina roll for AP only if one has not already occurred that turn.
- **Generation.** Reject contradictory Restrictions and contradictory Flaw activation conditions. For later milestones, review the revised delayed effects, environmental adjustments, Training and Tag rewards before enabling them.

## Combat sandbox reference

1. **Validate the content.** Start with Health, Stamina and three 100 Build Point (BP) examples from the SRD. Register their Function, Effect, Damage, Range, Trigger, Opposition and Restriction Tags. Check required combinations, incompatibilities, costs, budgets and resulting Skill Totals. A supported Tag needs legal targets, timing, resolution and interaction tests. Reject unsupported combinations even when individual Tags are supported.
2. **Resolve combat headlessly.** Given state, a command and seeded randomness, return the new state, ordered events and any pending choice. Run Initiative, Deployment, Surprise and normal rounds. Enforce movement, Stamina rolls, AP spending and end-of-turn retention. Lock eligible targets at declaration. Resolve D100 rolls, Advantage/Disadvantage, Critical choices, opposition and Final Degrees of Success. Apply Damage Value, Defeat Threshold, recovery and Enemy removal. Track Improvement marks separately from sandbox resets.
3. **Make choices playable.** Offer eligible Reactions at trigger creation and immediately after resolution. Track one use per Skill per event, prevent self-triggering, respect last-in-first-out order across sources and never revise a resolved effect retroactively. Let the player react or pass without a timer. Use the same legal commands for a foe that can deploy, approach, attack, reserve AP and react. Record the seed, versions and choices for replay.

Use these fixtures to test generic composition. No action handler should depend on the Skill's name.

| SRD example | Tags | Skill Total at 100 BP |
| --- | --- | --- |
| Strike | `[Action] [Attack] [Bludgeoning] [0]` | 70 |
| Fire Bolt | `[Action] [Attack] [Fire] [0] [1] [2]` | 60 |
| Defend | `[Reaction] [On Attack] [Defend] [Reactive] [Self Only]` | 80 |

### Art and controls

Stage a copper-cloaked wanderer and a lantern frog on a flooded bell causeway. The frog wears a municipal brass badge. Its throat lights up as it croaks, and a sleepy moth inside casts a silhouette. Use a side view, blue-green stone, amber highlights and five numbered spans reflected in water. Occupants can share a span. Sprite coordinates never determine range. Use the 480×192 battle canvas, crisp nearest-neighbor scaling and separately sized text. Preserve the sprite proportions on phones. Animate idle, movement, impact and Defend. Pair original bell tones and reed sounds with visible outcomes. Keep cosmetic variants independent of builds.

Show AP, Damage Value, turn and valid targets first. Reveal roll arithmetic, Tag text and disabled-action reasons on demand. Keep the action tray reachable in portrait mode. Use labels and shapes alongside color.

### Completion criteria

- One player and one foe can finish and restart the duel using touch, mouse or keyboard. Playwright covers deployment, moving, an out-of-range attempt, an attack, reacting and passing. Inspect screenshots and play through at phone and desktop sizes.
- Match all three fixtures. Rebuild Fire Bolt without `[1]` at 100 BP and verify a Skill Total of 65 with targets at distances 0 and 2 only. Verify a successful zero result, failed opposition, Critical consequences, AP retention, both Reaction windows, terminal Defeat choices and Enemy removal. Unsupported builds and illegal commands fail without spending AP or advancing randomness.
- Test unspecified Critical Failures with 2, 1 and 0 AP remaining after the Skill cost. Expect 1 AP, 0 AP and next-roll Disadvantage respectively. Losing the last AP must never also trigger Disadvantage. Verify that a specified Critical Failure consequence takes precedence.
- Verify that only a remaining Initiative tie consumes a seeded draw and a late Defend leaves the resolved event unchanged. Record a player Defeat once on entering the condition, without repeating the consequence each turn.
- Replay identical commands under the same seed and versions to identical events and state. Run at least 100 seeded AI duels. Investigate illegal choices, stalls and repeated states. A simulation timeout reports a failing seed and trace, never an in-game outcome.
- The production build loads under `/MUTTS-Crawl/` and replays the cached duel offline. Report browser coverage and remaining limits.

## Technical delivery

Use TypeScript and Vite with Phaser for the animated world and React for accessible controls and rules panels. Both consume engine events. Neither owns combat state. Keep mechanical and cosmetic randomness separate. Use Node's test runner for rules and simulations.

Pin Node and dependencies, commit the lockfile and run `npm ci`, type checks, tests, build and Playwright in GitHub Actions. On approved releases deploy only production `dist/` to Pages. Align Vite base, manifest start URL, icons and service worker scope with the repository subpath. Test installation, offline reload and asset paths.

Extend the existing versioned IndexedDB duel saves to cover full runs, including pending decisions. Validate imports, allow export, back up before transactional migrations and preserve incompatible saves. Stage new caches separately. Offer activation after a safe save, with recovery tests for interrupted upgrades.

## Designer decisions and open proposals

The [designer decisions](../AGENTS.md#designer-decisions-for-crawl) settle Initiative ties, GM Critical Failures and late Defend declarations. Explain the timing of Defend before the player passes. Other eligible Reactions can still matter after resolution.

**Death or Consequence is approved.** Whenever the player character becomes Defeated, pause for one decision regardless of how much Damage caused the Defeat. Show the exact consequence and its mechanical effects before the player chooses.

- **Death** ends the character's run after confirmation.
- **Consequence** keeps the character and applies the displayed consequence once. Start with a seeded random Flaw suited to the encounter. Save the pending offer so reloading preserves the same choice.

Follow the pinned SRD, *Death & Consequences → Gaining Flaws*. Validate the Flaw's Tags and Static Magnitude under normal creation rules. A Flaw gained during play grants **no additional BP**. Gaining a Flaw does not clear Defeated. The designer chose to end the sandbox duel and show the surviving build. No automatic rematch or recovery occurs. Future runs still need a recovery policy and a fallback when no supported Flaw fits.

**Milestone 2 · Independent Skills.** The [sandbox](GUIDE.md#independent-skills) supports any combination of three named Independents on Rowan’s turn. Each tracks its own Skill purchases, targeting, Damage, recovery and Reactions. The available roster is a sandbox fixture. Validate ordinary shared AP, optional Autonomous AP, Anchored movement, and a Stationary, Self-Directed Summon. Keep the solo duel available for comparison.

**Pending designer review.** Confirm whether the separate Autonomous deployment grant applies in the Deployment Round before Rowan’s first normal turn. The current build applies the grant and prohibits actions and Reactions until deployment ends. For taming, consider offering the Lantern Frog after victory as an Independent in a fresh duel. Do not award a new companion until acquisition rules are settled.

**Run proposal.** Connect settlements and wilderness to branching dungeon expeditions with hazards, environmental effects and optional objectives. Try one expedition per session. Offer randomized legal Skill, Tag or Wealth rewards. Let players evolve Skills through Improvement and optional Upgrades at the published times. Review session length and reward frequency through play. Consider carrying discoveries and cosmetics across runs. Decide retreat and persistence before building the run loop.
