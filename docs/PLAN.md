# MUTTS Crawl development plan

The first playable slice is a duel in which spending the last Action Point to close the distance can leave the player unable to Defend. Prove that decision works across five Combat Zones before building a dungeon around it.

**Kitchen-sink JRPG fantasy comes first.** Give each place a familiar purpose and a strange way of fulfilling it. A town hires lantern frogs as streetlights. A railway runs on bottled thunderstorms. Leave room for quiet discoveries and real danger alongside the absurdity.

Let evolution surprise the player. One lantern frog might grow into a walking lighthouse, another into a tiny glass moon orbited by moths. Treat these as visual ideas. The same form can support different builds, and every mechanical change must follow approved MUTTS rules.

Keep names, descriptions, encounter themes, art and sound references together in a small fantasy content catalog. Keep Tag execution, BP validation and procedural composition shared. Record the setting ID and content revision in saves and replays. Finish this setting before adding others or a selection screen.

## 1. Reuse a small, verified rules set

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

## 2. Build the duel in three steps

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

Stage a copper-cloaked wanderer and a lantern frog on a flooded bell causeway. The frog wears a municipal brass badge. Its throat lights up as it croaks, and a sleepy moth inside casts a silhouette. Use a side view, blue-green stone, amber highlights and five numbered spans reflected in water. Occupants can share a span. Sprite coordinates never determine range. Start with a 320×180 pixel art canvas, 32-pixel character silhouettes, crisp nearest-neighbor scaling and separately sized text. Animate idle, movement, impact and Defend. Pair original bell tones and reed sounds with visible outcomes. Keep cosmetic variants independent of builds.

Show AP, Damage Value, turn and valid targets first. Reveal roll arithmetic, Tag text and disabled-action reasons on demand. Keep the action tray reachable in portrait mode. Use labels and shapes alongside color.

### Completion criteria

- One player and one foe can finish and restart the duel using touch, mouse or keyboard. Playwright covers deployment, moving, an out-of-range attempt, an attack, reacting and passing. Inspect screenshots and play through at phone and desktop sizes.
- Match all three fixtures. Rebuild Fire Bolt without `[1]` at 100 BP and verify a Skill Total of 65 with targets at distances 0 and 2 only. Verify a successful zero result, failed opposition, Critical consequences, AP retention, both Reaction windows, terminal Defeat choices and Enemy removal. Unsupported builds and illegal commands fail without spending AP or advancing randomness.
- Test unspecified Critical Failures with 2, 1 and 0 AP remaining after the Skill cost. Expect 1 AP, 0 AP and next-roll Disadvantage respectively. Losing the last AP must never also trigger Disadvantage. Verify that a specified Critical Failure consequence takes precedence.
- Verify that only a remaining Initiative tie consumes a seeded draw and a late Defend leaves the resolved event unchanged. Record a player Defeat once on entering the condition, without repeating the consequence each turn.
- Replay identical commands under the same seed and versions to identical events and state. Run at least 100 seeded AI duels. Investigate illegal choices, stalls and repeated states. A simulation timeout reports a failing seed and trace, never an in-game outcome.
- The production build loads under `/MUTTS-Crawl/` and replays the cached duel offline. Report browser coverage and remaining limits.

## 3. Technical delivery

Use TypeScript and Vite with Phaser for the animated world and React for accessible controls and rules panels. Both consume engine events. Neither owns combat state. Keep mechanical and cosmetic randomness separate. Use Node's test runner for rules and simulations.

Pin Node and dependencies, commit the lockfile and run `npm ci`, type checks, tests, build and Playwright in GitHub Actions. On approved releases deploy only production `dist/` to Pages. Align Vite base, manifest start URL, icons and service worker scope with the repository subpath. Test installation, offline reload and asset paths.

Before persistent runs, add versioned IndexedDB saves with rules version, generator state and pending decisions. Validate imports, allow export, back up before transactional migrations and preserve incompatible saves. Stage new caches separately. Offer activation after a safe save, with recovery tests for interrupted upgrades.

## 4. Designer decisions and open proposals

The [designer decisions](../AGENTS.md#designer-decisions-for-crawl) settle Initiative ties, GM Critical Failures and late Defend declarations. Explain the timing of Defend before the player passes. Other eligible Reactions can still matter after resolution.

**Death or Consequence is approved.** Whenever the player character becomes Defeated, pause for one decision regardless of how much Damage caused the Defeat. Show the exact consequence and its mechanical effects before the player chooses.

- **Death** ends the character's run after confirmation.
- **Consequence** keeps the character and applies the displayed consequence once. Start with a seeded random Flaw suited to the encounter. Save the pending offer so reloading preserves the same choice.

Follow the pinned SRD, *Death & Consequences → Gaining Flaws*. Validate the Flaw's Tags and Static Magnitude under normal creation rules. A Flaw gained during play grants **no additional BP**. Gaining a Flaw does not clear Defeated. The designer chose to end the sandbox duel and show the surviving build. No automatic rematch or recovery occurs. Future runs still need a recovery policy and a fallback when no supported Flaw fits.

**Milestone 2 · Independent Skills.** The [sandbox](GUIDE.md#independent-skills) supports any combination of three named Independents on Rowan’s turn. Each tracks its own Skill purchases, targeting, Damage, recovery and Reactions. The available roster is a sandbox fixture. Validate ordinary shared AP, optional Autonomous AP, Anchored movement, and a Stationary, Self-Directed Summon. Keep the solo duel available for comparison.

**Pending designer review.** Confirm whether the separate Autonomous deployment grant applies in the Deployment Round before Rowan’s first normal turn. The current build applies the grant and prohibits actions and Reactions until deployment ends. For taming, consider offering the Lantern Frog after victory as an Independent in a fresh duel. Do not award a new companion until acquisition rules are settled.

**Milestone 3 · Procedural builds.** [Roll builds](GUIDE.md#roll-builds) generates three Flexible Basic choices against one Basic Foe per seed. Bellwater supplies names, motifs and artwork. The generator allocates BP, composes compatible Tags, validates the completed party and keeps generation draws separate from combat dice. The first slice covers attacks, Defend and Independent Skills on the existing causeway. Companion counts follow the budget and the generator's purchase preferences.

**Milestone 3, second pass · Build refinement.** Before progression and evolution, review how the generator spends BP across the whole party. Aim for 100 BP per non-passive Skill at Basic, allowing smaller purchases when meaningful Restrictions compensate for the lower Skill Total. Review two-companion purchases with the designer. Keeping two Rowan attacks, three Defends, two Independent bodies and two companion attacks at 100 BP each would cost 900 BP against a 600 BP budget.

In a local trial on seeds 0–299, allocating 100 BP where it fit changed the generated Foe while leaving the two-companion party unchanged. That party won 5 of 300 AI duels, down from 95 in v0.3.0. The Foe's Skill selection also changed, so the trial doesn't isolate BP. Compare target reach, available Reactions and AP use across all three drafts and human playtests before adopting changes. Leave unresolved restriction credits out.

**Run proposal.** Connect settlements and wilderness to branching dungeon expeditions with hazards, environmental effects and optional objectives. Try one expedition per session. Offer randomized legal Skill, Tag or Wealth rewards. Let players evolve Skills through Improvement and optional Upgrades at the published times. Review session length and reward frequency through play. Consider carrying discoveries and cosmetics across runs. Decide retreat and persistence before building the run loop.
