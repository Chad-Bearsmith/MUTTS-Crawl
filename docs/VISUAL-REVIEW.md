# Bellwater visual review

## Milestone 4.5 production conventions

- Use one expressive, still battle stance per appearance. The reference is Rowan and the Lantern Frog against Bellwater at dusk. Keep silhouettes, shadows and feet stable between commands. Animate deliberate movement, attack, Defend, impact and Defeat. Keep water and petals on separate layers. Reduced motion holds poses and suppresses effects.
- Use square pixels (1:1) in a 480×192 logical scene with Bellwater ground at 153. Windmill Hills and Ember Foundry place the ground at 156 and 145 respectively. The full canvas is always 5:2. Multiply the displayed width by the device pixel ratio, round to the nearest multiple of five and cap at 1920 physical pixels. Scale both axes by that width divided by 480. For example, a 370 CSS pixel battlefield on a 3× phone uses 1110×444 pixels. Fit each original cut into its available rectangle with one uniform scale. Never stretch either axis to fill the space. Recompute after resize or rotation. A Combat Zone spans 96 units. Give each appearance a preferred bounding box and posture. Fit the whole silhouette uniformly and use a second rank for crowds. Stance, facing, size, depth and flight convey no MUTTS properties. Test all five occupants in one zone and check the portrait list on a 320px phone.
- Keep a creature ID, source rectangles for battle and portrait, preferred size, natural facing, availability and named cosmetic variants together. Shared appearances may appear on either side. Reserve Enemy-only and Independent-only entries where appropriate. Variants must keep identity across the scene, menus and reloads. Draw new silhouettes for anatomical changes. Test a small representative batch before scaling production.
- For player customization, use the same boot anchor and facing for each pose. Align body, clothing, hair, scarf and accessories to each pose before compositing. Match colors and visible details in the portrait. A missing action pose falls back to the assembled stance with an effect. No layer implies a Skill, equipment slot or other mechanic. Full customization is planned for Milestone 8.
- Keep portraits and rules labels separate from battle art. Reserve space for costs, ordered Tags, inspections and AP payer choices before ornament. Review keyboard focus, compact controls, long lists and touch access at every change.

### Milestone 4.5 playtest · 0.4.15

**Pending designer review.** [Compare the three battlefields](GUIDE.md#compare-battlefields) with seed 10, Build 3. Scenery is a local visual preference. Every setting runs the same duel. The playtest retains the four creature bases, eight creature appearances and Rowan from the Bellwater sample. The [first setting minimums](ASSETS.md) are long-term targets.

1. **Source review.** Compare the 35 symbols at 16, 32 and 64 pixels, with and without color. Slashing and Piercing initially shared a diagonal shape. Piercing now points straight up. Distinguish Boost Stamina from Boost by its wing and Boost Attack from Piercing by its double chevron. Give Recover an open cross and Fortune a stem. The icon adds a cue to the printed Tags. Some related effects share a symbol. The sheet also contains reserve art.
2. **Gameplay review.** Use desktop, phone, short laptop and five-occupant cases. Old widths produced 23×16 boxes for the boot and flag. Remove those rules and check integer icon sizes. Keep the Battle Log beside commands on tall desktops. Use two columns for long lists on short laptops. Compare footing, silhouettes and the same controls across all three environments. Water and falling petals belong to Bellwater.
3. **Packaged review.** Compare launcher exports with the original 48×48 Twin Flames master, including simulated rounded and circular masks. Check independent asset decoding, actual Skill icons, battlefield switching and reload with networking disabled in Playwright. Keep the review material out of the offline game bundle. Physical launcher behavior remains a device check.

### Bellwater sample · 0.4.13

The designer approved the desktop and phone mock-ups. Use the actual game for sizing. At 320px the party grid uses two columns, and inspecting a Combat Zone shows each occupant with a dedicated portrait. At 1280×720 long action lists take priority over a large command portrait. Each Use button displays its AP cost. The bridge, game state, inscriptions and controls remain separate.

- `src/creatures.ts` assigns an artwork ID by seed independently of the combat and generation random streams. The Bellwater Enemy remains a Lantern Frog. Its mossy appearance is Enemy-only. Riverbell and both bellcat palettes are shared. The two clockwork owl and two wisp palettes are exclusive to Independent Skills. Fixed examples retain their original identities. Names in generated drafts are nicknames.
- Add original, separated transparent cuts and a portrait in `src/art.ts`. Record the family, availability, palette, footprint and facing in `src/creatures.ts`. Preview the same seed in the draft, on the bridge, in the target menu and after reload. Keep the source rectangle's proportions through attack and Defend. Only create textures for appearances used in play.
- Verify seed 36 (first draft) for a grounded Independent Skill, seed 133 for two, and the fixed seed 175 test for all five occupants. Check 320×680 at 1×, 390×844 at 3×, rotation and reduced motion. Physical-device comfort and other browser engines still need review. Revisit palette variety and encounter density before expanding to a large library.

## Milestone 3.5 record

### Production direction · 0.3.2

Use Option A’s classic side-on JRPG composition. At Bellwater, Rowan’s bright scarf and ivory hair stand out against deep water, the Lantern Frog carries a village belfry and Pip has gold wings. Keep the warm mill windows, purple dusk and falling petals. Reserve cinematic framing for banners.

- **Battlefield.** Keep scenery, actors and text separate. Draw in a 480×192 coordinate space on a 960×384 transparent canvas over the landscape. The five spans have equal width. Show ground actors side by side with Independent Skills above. Keep the acting pointer clear of the HUD. Tap a numbered zone after deployment to read its occupants.
- **Commands.** Use deep blue windows with gold corners, cream lettering, red meters and cyan AP diamonds. Show the ordered Tags on each Skill. Inspect the Skill name or any Tag by hover, keyboard focus or tap. Use a separate button to declare it. Preserve the separate Target menu, payer and Reaction choices. Compact the portrait for generated attacks and phones.
- **Regression checks.** Use seed 175 with all three Independent Skills in Zone III, then bring everyone together in IV. Check the middle plaque at 320×680 with reduced motion. With the solo draft from Zone I, check all eight attacks, Move and End turn at 1280×720 and 390×844. The formation test checks all 5,400 combinations of the current duelists and three optional Independent Skills. Revisit grouping for multiple enemies at Milestone 5.

### First pass · 0.3.0 to 0.3.1

| Scene | Finding and change | Check |
| --- | --- | --- |
| Eight Skills, seed 175, solo, Zone I | Move and End turn fell below a short laptop screen. The battlefield now holds its width. Long lists use three columns on wider displays. Brighter borders and Skill Totals distinguish available attacks. | At 1366×768 the control panel’s bottom moved from 966 to 730 CSS pixels. It fits at 1280×720 too. |
| Seed 175, all three fixed Independent Skills | The arrow on Target suggested a menu, yet each tap changed the target. A portrait list now shows self, ally or enemy, Combat Zone and distance. The gold pointer follows the acting fighter. | From Cog, targeting Glim takes two taps instead of four. Test all five occupants in one zone, change AP payer, then check the Reaction belongs to the target. |
| Phone combat | Closely spaced arrows made movement easy to mis-tap. Reserve room for both controls. Preserve the canvas proportions, animate the moth against the glowing throat and keep the pointer visible with reduced motion. | At 390×844 the generated movement buttons grew from 28×44 to 46×44 CSS pixels. At 320×680 the full party’s primary controls fit, with the log farther down. |

**Presentation conventions.** Use a bold serif for prominent desktop labels, the pixel face for compact controls and a plain face for rules and arithmetic. Keep gold for current focus and commitments, teal for available or selected options and coral for danger. Pair color with a label, position, icon or shape. Keep the choice, AP cost and acting unit together. Leave detailed arithmetic in the log and Skill sheets.

## Next playtest

1. **Read the turn with sound off.** On a phone, try a hit, miss, Defend and Critical. Can the player identify who acted, who paid and what changed without scrolling? Try a brief last-result line if the log is too far away. Listen separately for whether the current short synthesized cues distinguish these outcomes.
2. **Compare the draft.** Scout the frog and compare two parties on a narrow screen. The sticky confirmation helps, but reaching the frog still takes scrolling. Try a compact opponent summary if players miss it.
3. **Check crowded zones.** The airborne Independent Skills remain small. At Milestone 5, revisit grouping and targeting when multiple enemies can share a zone.

Chromium viewport checks covered 1280×720, 1366×768, 768×1024, 390×844 and 320×680. Playwright covered touch emulation, mouse, keyboard, targeting, offline play and replay. Physical-device comfort, other browser engines, screen reader use and listening quality remain unverified.

## Later presentation reviews

Review reward comparison and evolution feedback at Milestone 6, navigation and hazards at 7, world cohesion and customization at 8, accessibility and full-run pacing at 9, then animation, audio, performance and release polish at 10. Continue to fix usability problems between reviews.
