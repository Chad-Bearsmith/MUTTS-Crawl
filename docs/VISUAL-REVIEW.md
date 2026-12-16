# Visual Review

## Official Sprite References · Source Grid 128

The designer approved [these eight reconstructions](visual/README.md) as the style and quality baseline for all visual assets. Integration remains a separate decision.

1. **Source** — Compared the faces with the approved illustration and inspected all eight at 1× and enlarged, including edges on contrasting backgrounds.
2. **Layout** — Checked static five-Zone formations with eight figures layered in one Zone. Live desktop and phone gameplay checks remain pending the playable rebuild.
3. **Files** — Verified all 34,132 opaque pixels against their mapped source regions, binary transparency and exact agreement between individual frames and the native sheet. The 8.5 build remains a notice. Offline gameplay checks are pending.

## Asset Rebuild Batches

Follow the [batch review process](ASSET-REBUILD.md#approval-for-every-batch). Use one entry per submission. Link the file list and hashes, three check results, designer decision and any approved subset. Keep superseded revisions marked. Record game verification and publication separately.

| Batch | Scope | Review files and checks | Designer decision | Integration |
| --- | --- | --- | --- | --- |
| 01 | Rowan and design-03, battle stances, headshots and walkers | Planned | Pending | Blocked until approved |
| Launcher Study 01 | The Crossing · Full Title · Star & M | [Comparison and checks](#launcher-study-01) | Designer approved B · Full Title | PWA launcher only |
| Favicon Study 01 | Golden M · Winged Star · The Crossing | [Comparison and checks](#favicon-study-01) | Designer approved 01 · Golden M | Browser favicon only |

### Launcher Study 01

The designer approved [B · Full Title](visual/approved/launcher-01/B-Full-Title.png) for the PWA launcher. The master and 192 px export match the [original review files](visual/crossing-launcher-01.sha256). Verified the 192 and 512 px install exports against the 48×48 master pixel by pixel. Both stay outside the Milestone 8.5 build. The former Twin Flames install exports are retired.

1. **Artwork** — Drew the three candidates at 48×48. Checked the approved title, eight characters and four environments. Refined the staff, scarf, skyline, spacing and gold initial for small sizes.
2. **Context** — Compared square, round and rounded views in Chromium, including a safe-area crop and light and dark backgrounds. A retains the scene, B loses legibility at tab sizes and C retains the clearest initial. Physical launcher behavior remains untested.
3. **Files** — Rebuilt the three masters from the extracted archive. Checked 22 PNGs, six exact enlargements, both reference scales, the approved title and all four comparison columns. Verified the original 32 file hashes.

### Favicon Study 01

The designer approved [01 · Golden M](visual/approved/favicon-01/01-Golden-M.png) as the 16×16 browser favicon. `public/favicon.png` matches `native/01-Golden-M.png` in `Favicon-Study-01.zip` byte for byte ([file hashes](visual/favicon-study-01.sha256)). Twin Flames is fully retired. The two PWA install files remain unchanged.

1. **Artwork** — Drew 01 Golden M, 02 Winged Star and 03 The Crossing on individual 16×16 grids with colors from Full Title. Compared them with the title screen and eight official sprites in `context.png`.
2. **Context** — Verified each drawing in light and dark tab mock-ups and at 12× in offline Chromium at 1× and 2× display density. Golden M reads most clearly at tab size. Physical device checks remain open.
3. **Files** — Rebuilt all three candidates from the extracted archive, checked transparency, palette and exact 2× and 12× copies, and verified all 22 file hashes. The favicon stays outside the Milestone 8.5 build.

**Pages verification** — [Published the approved icons](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/49933250394) over the live Milestone 8 playtest (`a02c9d6`). The only changes were the three PNGs, their links in the page and manifest, and the offline cache (`8dc56d7ecf37e015`). Verified Save & Update locally. On Pages, checked every file against the tested release and confirmed the game and all icon requests loaded online and offline in Chromium. Physical home screen behavior remains untested.

## Historical Playtest Reviews · DO NOT USE Older Assets

The entries below describe retired artwork and earlier gameplay. Use the official sprites above for current decisions.

## Milestone 8 · Windmill Hills

Playtest review only. Ask the designer to assess the scale and style of the new map art and the two silhouettes before increasing the catalog.

1. **Native and enlarged drawings.** Examined the terrain, hats, faces, houses, each landmark and the furnace. Moved fringes away from the eyes and added banks below the orchard and mill. Differentiated duplicate pine cells and the town mill from the landmark mill. Checked that every cell in each walking and tile sheet is distinct with hard alpha. Compared Rowan, Mariner, Orchard and Twilight in their three poses, headshots and directional walk previews. Replaced the broad shoulder band with a smaller plate that leaves the hands visible.
2. **In play.** Inspected seed 3 at 1024×576, 667×375 and 320×680 in Chromium. Reworked map borders into continuous woods, differentiated the two streets and banks, and moved Town Menu into the control stack. Checked the five-occupant combat layout and the custom portrait and battle sprite at the Kiln. The new terrain and furnace are deliberately simpler than the painted Bellwater stage. Check whether that transition works in play.
3. **Release package.** Tested a fresh mobile viewport, town service, offline river crossing, Moon Orchard and a reload in the Kiln. A screenshot revealed the Belfry background overriding the furnace. Fixed the CSS ordering, inspected the corrected scene and added an offline rendered-image and portrait regression. Verified an exported desktop Journey in a separate narrow touch profile. Hardware performance and physical device installation remain untested.

## Milestone 6 Journey prototypes

The town and inventory are additional playtest art. The review sheet was sent to the designer. Final art approval remains open.

1. **Source.** Checked the sunset market at native size and 2×. Examined all sixteen inventory cells at 1× and 8× for silhouette, outline and contrast. The inventory test compares distinct drawings and checks hard transparency. The town keeps the fountain below the bridge and the party on the stone paving.
2. **In play.** Checked the market, Reward, two-Independent party and fusion losses on desktop and narrow phone. Compared Courier → Postmaster, Scarab → Geode Scarab and Gryphon → Ibis Gryphon on 1024×576, 844×390 and 320×680 screens. Increased phone control spacing. Kept every Skill text-only.
3. **Production.** Checked the compiled site in Chromium, including a touch Beacon, offline reload, Reward, town return and fusion. Rechecked each accepted form on deployment after reload. No launcher or battle sheet changed. Physical phone checks remain open.

## Milestone 5 encounter pilot

The designer approved using the new drawings for playtesting after quality checks. This approval covers the pilot only.

1. **Source and native sheets.** Reviewed the original drawings, native and enlarged stances, silhouette gaps, headshot crops and alignment with the existing cast. The eleven new poses occupy 78–128 pixels in width and 75–120 in height. Tests check hard alpha, a common bottom at row 125 and transparent spare cells.
2. **Gameplay and palettes.** Compared all 45 stance and portrait pairs at 64 and 32 pixels. Checked seed 133 with six combatants, three sharing Zone II, on Riverside Plaza, Windmill Hills, Ember Foundry and Bellwater Causeway. Inspected the 320 px portrait layout and landscape controls. Corrected the targeting corners and verified selection through the Zone numeral. Defeated Independents remain dimmed.
3. **Production and offline.** Checked the packaged sheets, offline Beacon replay, a subsequent Boss portrait and stance, the two-Independent party, region switching and save import. Chromium emulated phone sizes and touch. Physical-device and other browser checks remain open.

## Milestone 4.5 production conventions

- Use one expressive, still battle stance per appearance. The reference is Rowan and the Lantern Frog against Bellwater at dusk. Keep silhouettes, shadows and feet stable between commands. Use a short forward step for every Attack. Show the result at the target with a number or MISS and a small recoil on Damage. Keep projectiles, trails and bursts out of attacks. Animate movement, Defend and Defeat separately. Keep scenery still between commands. Omit animated glints, drifting petals and other ambient overlays. Reduced motion holds poses and suppresses effects.
- Use the [approved 512×288 landscape layout](ASSETS.md#native-pixel-canvases) and 128×128 battle frames at two source pixels per logical unit. Test the full right panel, all five Zones, phone safe areas and rotation. Verify the same square pixel scale across foreground and background.
- Use visible bounds for spacing. Stagger mixed sizes throughout each column and reposition before layering from back to front. Keep faces, identifying features and target indicators readable. Allow inspection of every occupant. Test six, seven and eight sprites together, including a full-size figure. These counts test readability and impose no mechanical limit.
- Compare head size at a fixed standing height, then compare heights at similar proportions. Measure crown to soles separately from the full silhouette including hair, clothing and accessories. Keep size and position cosmetic.
- Keep a creature ID, source rectangles for battle and portrait, preferred size, natural facing, availability and named cosmetic variants together. Shared appearances may appear on either side. Reserve Enemy-only and Independent-only entries where appropriate. Variants must keep identity across the scene, menus and reloads. Draw new silhouettes for anatomical changes. Test a small representative batch before scaling production.
- For player customization, use the same boot anchor and facing for each pose. Align body, clothing, hair, scarf and accessories to each pose before compositing. Match colors and visible details in the portrait. A missing action pose falls back to the assembled stance with an effect. No layer implies a Skill, equipment slot or other mechanic. Full customization is planned for Milestone 8.
- Keep portraits and rules labels separate from battle art. Reserve space for costs, ordered Tags, inspections and AP payer choices before ornament. Review keyboard focus, compact controls, long lists and touch access at every change.
- Keep Skill names, totals and Tags on their original backgrounds during inspection. Show tooltips on hover, focus and tap. Reserve the focus outline for keyboard navigation.

## Combat panel review · 0.4.18

1. Compared four native 64×64 windows on the existing Lantern Frog stance at 20, 32, 64 and 180 px. The window starting at (5, 50) keeps both eyes, flowers and the cream chin in frame. Riverbell uses the same window with its own palette.
2. Checked desktop, a 320 px phone and five occupants in one Zone. Separated the Acting and Target buttons from static AP. Limited hover feedback to the relevant label. Kept the condition count on one line so it clears the AP row.
3. Used seed 20, Build 1 on the packaged game with touch and motion enabled. Verified a ranged Attack draws moving sprites without an icon in flight. Checked the target picker and confirmed that the portrait and 37/165 Damage after Regenerate survived an offline reload.

## Field Journal playtest · 0.4.17

1. Checked atlas alpha, pose bounds and anchors against original Rowan and Lantern Frog, the two-wing Pip design and the interface icon sheet. Removed per-Skill icons.
2. Inspected deployment, the three drafts, targeting and Reactions at 512×288 and desktop and phone sizes. Adjusted long restriction labels and allowed a third row of ordered Tags. Tapping a portrait opens active Banes and Boons.
3. Checked the packaged Pages build offline, including palette changes, crowded formations, held poses and resumed choices. Designer review of the published playtest remains open.

## Earlier review records

These findings describe the previous layout and assets. Use the production conventions above for new work.

### Clarity pass · designer review

The initial native review found fuzzy stances and backgrounds, a full-body frog portrait, flat icons and unsuitable exploration samples. Follow the [headshot standard](ASSETS.md#headshot-standard). Keep the four other portrait sources and the object studies. Retain the approved 16×16 Boost Health, Move, Defend and Fire drawings.

The separate review sheets show all eight redrawn poses, three simpler stages, the frog headshot and its Riverbell palette, six-pip die, shaded Regenerate and a rock option for Bludgeoning. The new 32×32 walkers, merchant portrait and map compositions are studies. Compare the revised proportions with the previous pass before adopting them. Verify the approved set again in the packaged game before release.

### Native canvas review · 0.4.16

**Local review candidate.** Use the [native canvas standard](ASSETS.md#native-pixel-canvases). This earlier hold on publishing was lifted for the Field Journal playtest. The designer subsequently authorized Milestone 5.

1. **Source.** Compared the 16, 24 and 32 grids at the same display sizes. Use the approved 16×16 Boost Health, Move, Defend and Fire. The candidate also incorporates the revised Sound, Health, Bludgeoning, Piercing and Reduce Bane. Checked 35 cells at native and enlarged sizes. Converted eight battle poses and five portraits, including the two-wing stance shared by Pip and Dawn. Removed a one-pixel baseline shift by aligning after alpha cleanup.
2. **Gameplay.** Inspected the 1280 px desktop, 360 px phone and seed 175 crowded 320 px formation. Seed 10, Build 3 exercises all three scenes. Geometry tests check the stance footprint, square pixels, icon dimensions, steady poses and 3× phone rotation. The smallest crowded sprites lose detail. Use the occupant portraits for identification.
3. **Package.** Checked launcher masks, packaged art, independent portable startup, offline battlefield changes and reload in Chromium. Physical device installation remains unverified. The exploration, effect and shop studies stay outside the offline bundle.

### Milestone 4.5 playtest · 0.4.15

**Previous sample.** [Compare the three battlefields](GUIDE.md#compare-battlefields) with seed 10, Build 3. Scenery is a local visual preference. Every setting runs the same duel. The playtest retains the four creature bases, eight creature appearances and Rowan from the Bellwater sample. The [first setting minimums](ASSETS.md) are long-term targets.

1. **Source review.** Compare the 35 symbols at 16, 32 and 64 pixels, with and without color. Slashing and Piercing initially shared a diagonal shape. Piercing now points straight up. Distinguish Boost Stamina from Boost by its wing and Boost Attack from Piercing by its double chevron. Give Recover an open cross and Fortune a stem. The icon adds a cue to the printed Tags. Some related effects share a symbol. The sheet also contains reserve art.
2. **Gameplay review.** Use desktop, phone, short laptop and five-occupant cases. Old widths produced 23×16 boxes for the boot and flag. Remove those rules and check integer icon sizes. Keep the Battle Log beside commands on tall desktops. Use two columns for long lists on short laptops. Compare footing, silhouettes and the same controls across all three environments. Use the painted river and flowers for Bellwater.
3. **Packaged review.** Compare launcher exports with the original 48×48 Twin Flames master, including simulated rounded and circular masks. Check independent asset decoding, actual Skill icons, battlefield switching and reload with networking disabled in Playwright. Keep the review material out of the offline game bundle. Physical launcher behavior remains a device check.

### Bellwater sample · 0.4.13

The designer approved the desktop and phone mock-ups. Use the actual game for sizing. At 320px the party grid uses two columns, and inspecting a Combat Zone shows each occupant with a dedicated portrait. At 1280×720 long action lists take priority over a large command portrait. Each Use button displays its AP cost. The bridge, game state, inscriptions and controls remain separate.

- `src/creatures.ts` assigns an artwork ID by seed independently of the combat and generation random streams. The Bellwater Enemy remains a Lantern Frog. Its mossy appearance is Enemy-only. Riverbell and both bellcat palettes are shared. The two clockwork owl and two wisp palettes are exclusive to Independent Skills. Fixed examples retain their original identities. Names in generated drafts are nicknames.
- Register the pose cells and portrait in `src/pixels.ts` for extraction by `src/art.ts`. Record the family, availability, palette, footprint and facing in `src/creatures.ts`. Preview the same seed in the draft, on the bridge, in the target menu and after reload. Keep the source rectangle's proportions through attack and Defend. Only create textures for appearances used in play.
- Verify seed 36 (first draft) for a grounded Independent Skill, seed 133 for two, and the fixed seed 175 test for all five occupants. Check 320×680 at 1×, 390×844 at 3×, rotation and reduced motion. Physical-device comfort and other browser engines still need review. Revisit palette variety and encounter density before expanding to a large library.

## Milestone 3.5 record

### Production direction · 0.3.2

Use Option A’s classic side-on JRPG composition. At Bellwater, Rowan’s bright scarf and ivory hair stand out against deep water, the Lantern Frog carries a village belfry and Pip has gold wings. Keep the warm mill windows, purple dusk and wisteria. Reserve cinematic framing for banners.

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

## Milestone 7 Flooded Belfry

1. **Source review.** Inspected the sheet, enlarged strides and original battle stage. Checked every cell for duplicates, blank cells and partial alpha. All 88 tile drawings and 12 walker frames are distinct within their sheets.
2. **In play.** Compared the 512×288 entry, 1024×576 combat, 844×390 relic and 320×680 phone views in Chromium. Lifted obscured object markers over Rowan, aligned planks across each bridge, reduced repetition in paving and let notices clear. Rechecked the entry and the route west from the wheel.
3. **Packaged build.** Reloaded offline, recovered the relic and took the lift, then imported a Watch and scouted it. Seed 16 puts the Objective, two allies and mist in Zone I. Combined the markers into one line above the Objective strip. Checked the revised deployment screen and the phone layout. Automated touch checks include a 2× phone.

Playtest art remains open for designer feedback. Physical phones and other browser engines still need review.

## Later presentation reviews

Review reward comparison and evolution feedback at Milestone 6, navigation and hazards at 7, world cohesion and customization at 8, accessibility and full-run pacing at 9, then animation, audio, performance and release polish at 10. Continue to fix usability problems between reviews.
