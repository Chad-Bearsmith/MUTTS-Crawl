# Build Review 21 · Multiple Enemy encounters

**Designer approved the interactive preview.** The group rules from Build Review 20 and the controls from Review 21 are in 0.8.13 for new Journeys. See the [integration checks](BUILD-REVIEW-23.md). The following sections document the original study.

## Try it

Open **MUTTS-Build-Review-21.html** in a current browser. It runs offline. Choose **Fight**, then use **Menu → Other Encounters** to change scenes. **Menu → Restart Turn** repeats the same rolls. **View Approach** resets to the encounter roster.

| Location | What to try |
| --- | --- |
| Riverside Plaza | Check all four names before Fight. End Turn immediately, then Defend or Pass on Lantern Spit. Continue through the enemy actions and compare the recap with the Battle Log. |
| Windmill Hills | Choose the Target strip. Rootling is beyond Ember Strike’s reach. Switch to Fire Bolt to reach it. |
| Flooded Belfry | Tap the III banner. Choose any subset for Firebreak, then compare with Flashover. On the opening turn Flashover hits all four, defeats two and leaves two eligible for the next attack. |
| Sunken Kiln | End Turn, Defend, Continue and Defend again. The second Cinder Veil rolls a critical success. Choose Double Degrees to see the damage change from 76 to 60. |
| Ferry Crossing | Flashover starts with both nearby enemies selected. Add Rowan in the picker to see the extra confirmation. Back cancels the attack. |
| Autumn Weir | Compare the Heroic Foe and Basic Foe in the same roster. Inspect a portrait in battle for current conditions. |
| Ember Foundry | With Forked Flame, add the Gryphon to the Geode Scarab. Use the Skill and Continue to see one victory and one 10 Wealth payout. |

## Proposed controls

- A single lead sprite carries the group count on approach. Each enemy has a portrait, name and tier before Fight. The group occupies one existing map site. The panel keeps enemy Skill lists, Flaws and player power private.
- Tap a visible sprite to aim. Use a Zone banner for a local list or the Target strip for the whole field. Four portraits fit per page. The field stays visible. **Back** cancels draft changes and **Select** keeps them. Only **Use** commits the action.
- Left and right cycle Skills. Up and down cycle legal enemy selections. Tab focuses a control, Enter or Space activates it, and Escape backs out. With the field focused, Space also confirms a result.
- The Reaction panel shows the attacker, incoming Skill, forecast damage and Bane, Rowan’s current damage and threshold, and available AP. After a Defend, compare incoming and final damage. Each result waits for Continue. One area attack lists all recipients together. Open the Battle Log for the rolls and condition changes.
- The last screen summarizes the enemy actions or the final outcome. Retry Turn, Encounters and the scenario menu are preview controls.

## Scope and verification

These seven staged encounters use fixed combat positions, wounds, purchases and seeds. Each covers one player turn and the following enemy sequence, ending earlier on victory or defeat. The combat engine generated the choices, rolls and results. The HTML follows that recording and never writes a Journey, spends real resources or grants a saved reward. The map views are static approaches. The preview does not test movement between sites, procedural placement rates, balance or long-term progression.

The picker reached all 1,849 recorded player Skill uses across 4,615 decision branches. The audit verified 8,090 confirmations and 8,959 recipient results, including 244 Reaction windows and 12 critical choices. The recorder rechecked 145 branches for identical state and log. It merged 45 duplicate Explosive declarations where Include Self could have no effect. The live picker also hides equivalent Include Self choices while preserving the underlying replay indices.

Chromium checked 42 native views and 50 layout states across five display profiles. The checks covered keyboard, pointer, emulated touch, rotated landscape fallback, the five 136-pixel Zones, 128×128 sprite frames, 72×72 portrait frames and the 64×64 crop alignment. All 292 game tests and both TypeScript checks passed. Physical phones and other browser engines remain untested.

**Next step.** Integrate the approved group count, roster, targeting, Reaction display and results into playable Journeys. Check existing solo saves, mid-combat reloads, replay, fleeing, defeat and a single payout on victory. High-tier balance remains a separate review.
