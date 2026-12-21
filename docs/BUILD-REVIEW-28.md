# Build Review 28 · Multitarget Remove

**Playtest 0.8.16** implements the targeting change from [Review 27](BUILD-REVIEW-27.md). The designer approved the picker for release after verification. The rules for Reaction chains, the automatic command limit, encounter generation and balance are unchanged.

## Choosing conditions

Choose the recipients of [Multitarget N] or [N Targets], or the Zone and self eligibility for [Explosive N]. The game collects eligible conditions from the resulting recipients. When there are no optional matches, it skips the list and keeps the Skill available.

- Every recipient has their own allowance. [Remove Bane] and [Remove Boon] cover their own type first. [Remove] covers either type. Selecting a replacement changes only that target. The preview uses the selected conditions.
- **Skip Remove** keeps all optional conditions in place. [Remove X] still selects its named match automatically. [Multiremoval] still supports any subset. Ordinary single-target menus retain their previous choices.
- Closing the picker makes no roll and spends no AP. A locked delayed Skill keeps the chosen removals. A delayed Skill with deferred targets uses the conditions present at release. Resolving it costs no additional roll or payment.
- Automated choices select helpful conditions within each recipient’s allowance. The rules engine rechecks the submitted selection.

## Performance and compatibility

The [comparison](../scripts/review28.mjs) replays Coin Diver against four Mythic Foes at encounter seed 1650807919. The original decision included 7,035 Pry Loose combinations and three other commands. The new decision contains four initial Pry Loose options and the same three other commands. All 7,035 final selection keys and previews matched exactly. Twelve sampled declarations, covering skips and partial and full selections, produced identical combat states.

The median time to build the **complete initial decision** fell from 1,307 ms to 4.15 ms on the test host. Both measurements use five calls after a warmup under Node 24. This excludes rendering, interaction time and the later preview of the individual selection. Device performance varies.

The save format stays in `journey-v17` and generator choices remain intact. Decisions with the new ordering store a `targetsFirst` marker around the chosen index and optional condition indices. This includes unrelated actions on that menu, such as Move and End Turn. When loading an older, unmarked choice on an affected menu, the game reconstructs the old ordering for that decision alone. Such historical choices can still incur their old enumeration cost on replay.

The [Journey tests](../tests/review28.test.ts) exercise all 39 previous choices on two Fusion routes. They also check new selected, skipped, Move and End Turn choices, delayed and timed targeting, opponents, mixed condition types, invalid indices and two recipients with 64 Boons each. The [interface tests](../tests/interface.spec.ts) play both routes with touch and keyboard, cancel, replace a selection, commit or skip, verify the saved choice and resume the battle.

Replaying the original 981-command Coin Diver fight with the historical menu indices reproduced the original outcome.

## Reproduction

From the repository root with Node 24 and Chromium available, run the following commands.

```sh
node scripts/review28.mjs
npm run check
npm test
npm run build
npm run test:browser
npm run test:playable
```
