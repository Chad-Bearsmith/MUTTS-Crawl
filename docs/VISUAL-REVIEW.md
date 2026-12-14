# Bellwater visual review · Milestone 3.5

**Keep the causeway.** Rowan’s copper hat, the frog’s glowing throat and the reflected sunset make this place recognizable even at phone size. The biggest distraction was the bridge changing scale when the command area changed. Keep the world steady and let the controls adapt.

## First pass · 0.3.0 to 0.3.1

| Scene | Finding and change | Check |
| --- | --- | --- |
| Eight Skills, seed 175, solo, Zone I | Move and End turn fell below a short laptop screen. The battlefield now holds its width. Long lists use three columns on wider displays. Brighter borders and Skill Totals distinguish available attacks. | At 1366×768 the control panel’s bottom moved from 966 to 730 CSS pixels. It fits at 1280×720 too. |
| Seed 175, all three fixed companions | The arrow on Target suggested a menu, yet each tap changed the target. A portrait list now shows self, ally or enemy, Combat Zone and distance. The gold pointer follows the acting fighter. | From Cog, targeting Glim takes two taps instead of four. Test all five occupants in one zone, change AP payer, then check the Reaction belongs to the target. |
| Phone combat | Closely spaced arrows made movement easy to mis-tap. Reserve room for both controls. Preserve the canvas proportions, animate the moth against the glowing throat and keep the pointer visible with reduced motion. | At 390×844 the generated movement buttons grew from 28×44 to 46×44 CSS pixels. At 320×680 the full party’s primary controls fit, with the log farther down. |

**Presentation conventions.** Use the pixel face for commands and names, the plain face for rules and arithmetic. Keep gold for current focus and commitments, teal for available or selected options and coral for danger. Pair color with a label, position, icon or shape. Keep the choice, AP cost and acting unit together. Leave detailed arithmetic in the log and Skill sheets.

## Next playtest

1. **Read the turn with sound off.** On a phone, try a hit, miss, Defend and Critical. Can the player identify who acted, who paid and what changed without scrolling? Try a brief last-result line if the log is too far away. Listen separately for whether the current short synthesized cues distinguish these outcomes.
2. **Compare the draft.** Scout the frog and compare two parties on a narrow screen. The sticky confirmation helps, but reaching the frog still takes scrolling. Try a compact opponent summary if players miss it.
3. **Check crowded zones.** The airborne companions remain small. At Milestone 4, test status indicators and Reaction prompts with motion reduced. At Milestone 5, revisit grouping and targeting when multiple enemies can share a zone.

Chromium viewport checks covered 1280×720, 1366×768, 768×1024, 390×844 and 320×680. Playwright covered touch emulation, mouse, keyboard, targeting, offline play and replay. Physical-device comfort, other browser engines, screen reader use and listening quality remain unverified.

## Later presentation reviews

Review reward comparison and evolution feedback at Milestone 6, navigation and hazards at 7, world cohesion and customization at 8, accessibility and full-run pacing at 9, then animation, audio, performance and release polish at 10. Continue to fix usability problems between reviews.
