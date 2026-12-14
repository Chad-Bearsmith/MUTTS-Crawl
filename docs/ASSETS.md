# First Setting Asset Plan

**Approved production plan.** These minimums apply to the completed first fantasy setting. Use eight regions for budgeting until the world map is defined. Build small playable batches first. The [roadmap](PLAN.md#proposed-milestones) sets the order.

Keep the [approved battle art and proportions](VISUAL-REVIEW.md). Use 16×16 Skill icons with distinctive silhouettes, the selected 48×48 Twin Flames dungeon entrance for the PWA, and region-specific window palettes. The current duel has one player design, four creature bases with eight appearances, and three combat backgrounds. Windmill Hills and Ember Foundry are selectable visual settings for the same encounter. The Milestone 4.5 batch awaits designer review.

## What Counts

- A **base** needs its own readable design. For a creature, change the silhouette and anatomy. For a background, change the composition and landmarks. For a tileset, supply a distinct, usable collection of terrain and connections.
- A **drawn variant** retains its base and changes the visible art, such as a different shell or roof. A **recolor** changes only the palette. Three palettes means the original plus two alternatives. Frames, poses, facings, portraits, crops, scale exports and procedural combinations never add bases.
- Count a shared design once. A recolor cannot qualify as an exclusive design. Select a base first, then a compatible variant and palette. Adding palettes must never increase how often a creature appears.

## Approved Minimums

### Creatures

| Access | Bases | Extra drawn variants | Palettes per form | Total looks |
| --- | ---: | ---: | ---: | ---: |
| Shared by Enemies and Independent Skills | 256 | 64 | 3 | 960 |
| Enemy only | 256 | 64 | 3 | 960 |
| Independent Skill only | 256 | 64 | 3 | 960 |
| **Unique catalog** | **768** | **192** | **3** | **2,880** |

Enemies and Independent Skills each draw from **512 bases and 1,920 looks**. Each has access to the shared pool and its own exclusive pool. Count the shared pool once in the unique catalog. Reserve 32 of the 256 Enemy-only bases for distinctive bosses. No form determines its build, tier or Tags. New monsters during play come through rare random [Independent] Skill Rewards.

For budgeting, each region averages 96 bases, with 32 shared, 32 Enemy-only and 32 Independent-only. Assign each base a home for counting and allow appropriate appearances elsewhere. Plan one extra drawn form for every four bases across each pool. For example, a Lantern Frog with a different shrine roof is a variant. A walking lighthouse with a different body plan merits its own base. Neither implies an evolution rule.

Deliver a battle stance and matching portrait for all 960 drawn forms. Keep still idles. Share movement and impact effects where possible. Draw extra action poses where they improve the read, starting with bosses. Use deliberate palette ramps and preserve distinguishing features in the portrait, menus and battle.

### Players and NPCs

**Use a customizable player with an editable preset catalog.** Offer Choose, Randomize and Customize at the same step. Every preset opens in the editor. Randomize can start from any approved preset and vary unlocked features. Allow players to keep the parts they like. Keep Rowan available as a recognizable choice.

| Asset | Base minimum | Additional work | Result |
| --- | ---: | --- | --- |
| Player | 4 body silhouettes | 6 curated outfits per body, each with 4 palettes | 24 editable presets, 96 preset looks |
| Customization parts | 12 hairstyles, 8 faces, 12 accessories | 8 skin tones, 8 hair colors, 8 clothing palettes including the preset colors | Test compatibility per body. Exclude combinations from the count |
| NPCs | 64 people | 1 additional drawn outfit per person, 3 palettes per outfit | 128 drawn forms, 384 looks |
| Named NPC portraits | 24 of the 64 people | 2 additional expressions per portrait | 72 expressions including neutral |

Use the same saved appearance choices for battle, portrait and exploration. Align head, hands and feet per pose. Each preset must work in a still stance, attack, Defend, portrait and four-direction walk. Start with three walk frames per direction, including the standing frame. That gives 16 views to check per preset, or 384 before recolors. NPCs need the map views. Combat-capable NPCs also need battle art. Keep cosmetic layers independent of [Transferable] Skills and all mechanical choices.

**Why this approach?** A fixed catalog is faster to author but limits personal identity. A modular editor makes every additional part a compatibility task. Prototype two bodies and four presets first. Restrict incompatible pairings explicitly and test hats against hair, long coats against legs and every frame against the ground line. Store component IDs and palette choices locally. Never render an entire catalog of combinations in advance.

### Icons, Interface and Effects

| Asset | Base minimum | Variations and recolors |
| --- | ---: | --- |
| Skill icons | 128 | 10 Damage types, 22 other action or Reaction symbols, 48 effect symbols, 24 passive or defensive symbols and 24 Independent or utility symbols. No palette duplicates |
| Bane and Boon indicators | 47 | One per pinned definition. Reuse matching effect art. Use separate indicators for state and text for bound variables |
| Equipment and Reward icons | 64 | 1 drawn alternative each, 2 palettes per form, 256 looks |
| Menu, map and HUD symbols | 48 | 16 per group. Derive focus, disabled and selected states without recoloring the meaning |
| Interface frames | 1 coordinated set | 8 regional treatments. Keep typography, layout, focus and danger cues stable |
| Combat effects | 32 sequences | 10 Damage, 8 support, 6 Reaction and 8 movement or outcome effects. Reuse timing and vary color only when meaningful |
| Ambient effects | 12 loops | 2 treatments per loop, 24 looks across wind, water, embers and other local details |
| App identity | 1 launcher master and 1 wordmark | Generate favicon, install sizes and masks from the master. Check the smallest exports separately |

Use a Skill’s actual effect and bound Tags to select its icon. Keep full Tags visible. A distinct perimeter should separate Fire from Radiant and Boost Defend from Defend. A broader mechanical catalog can require more art. These are coverage floors, never limits. Avoid adding counts across categories that reuse art.

### World and Locations

| Asset | Base minimum | Variations and recolors |
| --- | ---: | --- |
| Overworld tilesets | 8 × 48 source tiles | 16 extra drawn alternates per set, 512 tile drawings |
| Dungeon tilesets | 16 × 64 source tiles | 24 extra drawn alternates per set, 1,408 tile drawings |
| Town and interior tilesets | 8 × 48 source tiles | 16 extra drawn alternates per set, 512 tile drawings |
| Landmarks and map markers | 48 | 1 structural variant each, 96 looks |
| Props and interactables | 128 | 1 alternate or changed state each, 256 drawings |
| Location backgrounds | 32 | 1 alternate lighting or weather treatment each, 64 looks |
| Combat backgrounds | 48 | 2 lighting, weather or foreground treatments each, 144 looks |

Budget eight visually distinct regions to estimate work. Each gets one overworld kit, two dungeon kits, one town kit, four location scenes and six combat stages. Example location subjects are a town entrance, shop, rest site and landmark. Example battle subjects are two wilderness routes, a landmark, two dungeon interiors and a boss arena. Revise the allocation when the world map is decided.

Prototype 16×16 map tiles with larger objects spanning cells. Include complete edges, inner and outer corners, paths, crossings, doors and terrain transitions as appropriate. A set must cover every supported connection even if that exceeds its target. Generated joins, rotations, lighting filters and palette shifts add zero source tiles. Include walkable boundaries, hazard cues and paired open or closed states where relevant. Test seams, navigation and legibility on generated maps.

Separate scenic location views from playable battle stages. Keep the latter at 5:2 with five readable Combat Zones and clear footing. Verify silhouettes against the lightest and darkest parts of each scene. Preserve local identity through geography, architecture, materials and light. Use the same controls in Bellwater’s violet dusk, Windmill Hills’ greens and Ember Foundry’s copper shadows.

## Production Order and Checks

1. **M5 · Encounter pilot.** Reach 12 creature bases in total, including 6 shared, 2 Enemy-only and 4 Independent-only. Include one boss. Test 3 additional drawn forms, 3 palettes per form, 16 Skill icons and 3 combat stages. This means 45 creature looks. Validate groups, target portraits, crowded zones and a 320 px screen.
2. **M6 · Rewards and evolution.** Prototype 16 equipment or Reward icons, two visibly different evolution examples and one rest or shop background. Check names, cosmetic continuity and actual Tags. Do not assume a new evolution mechanic.
3. **M7 · Dungeon pilot.** Finish one dungeon kit with 64 source tiles and 24 alternates. Test generated routes, hazards, exits and combat transitions. Reuse scenery only where the location agrees.
4. **M8 · World pilot.** Complete one region end to end. Include a second dungeon kit, overworld and town kits, 8 NPCs, 4 location backgrounds and 6 battle stages. Test the two-body player prototype before expanding it.
5. **M9–10 · Scale and release.** Expand in batches throughout development. Review actual repetition, gaps, production hours, installed size and peak memory after each batch. Revisit totals before bulk production. Verify full offline play, updates and performance on physical phones before release.

For each batch, write a short regional brief, sketch silhouettes, prepare original art, register stable IDs, then review it in generated scenes. Record family, pool, variant, palette, portrait, footprint, anchor, region and file size. Test appearance persistence across menus and reloads. Keep cosmetic randomness separate from generation and combat. Follow the [generation rules](GENERATION.md) and the [visual checks](VISUAL-REVIEW.md).

Record compressed bytes and decoded texture memory separately. Keep palette masks and small color tables where practical. Load only needed scenes into memory and keep required assets available offline. Divide the measured production time and bytes by approved bases, then project the cost of the remaining catalog before scaling up production.
