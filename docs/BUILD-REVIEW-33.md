# Build Review 33 · Bane-only Environmental Zones

**0.8.21** · [Play](https://chad-bearsmith.github.io/MUTTS-Crawl/) · [Environmental Zone guide](ENVIRONMENTAL-ZONES.md) · [Original variations](BUILD-REVIEW-32.md)

## What changes in combat

**Cinder Vent** in Ember Foundry deals Fire Damage at the start of an occupant’s turn. It can also hinder an Action, Reaction or Attack, or amplify incoming Banes. With Unweave you can target the vent and remove the Fire across both columns while leaving the second Bane in place. An Enemy can use that same opening.

**Blight Spores** in the Flooded Belfry can reduce incoming recovery or amplify incoming Banes. Move the intended recipient out before healing if the spores reduce recovery. **Loose Planks** in the Sunken Kiln can hinder Defend or Reaction. A character relying on a Reaction without Defend cares which one is active. Inspect the **EZ** marker to learn the effect.

## Frequency and placement

Keep the existing 15% overworld, 25% optional dungeon and 10% required guardian draws. Use the same theme, pool, weights, deployment limits, layout, specialist opponents and drainage rules. A clear encounter stays clear. Every Boon-only placement stays intact.

Once a source that already carries a Bane is selected, a separate seeded draw gives it a **40% chance** of taking its local Bane-only form. This produces roughly one pure hazard per five environmental encounters in the sample. No extra encounter roll is made. The remaining 60% use the same effect draw as 0.8.20. Scalding Haze can still roll Blind by itself.

A dungeon draws once per source per visit. Repeated appearances on different floors have the same name and original effects, including appearances in guardian fights. A new fight starts with the source intact. Overworld replacements draw from their own encounter seed. The new key is independent of combat dice. New Journeys use `crawl-64-v8`. Existing `journey-v17` saves keep their recorded generator and indexed choices.

Every covered column has an adjacent exit. New guardian hazards apply just one Magnitude 5 Bane and never deal recurring Damage. Elsewhere, a hazard can have a second Bane. Only locations already dealing recurring Damage can draw that effect, at the same Magnitude and Damage type.

## Catalogue

| Effects | Outcomes in 0.8.20 | Outcomes in 0.8.21 | Outcomes with layouts in 0.8.21 |
| --- | ---: | ---: | ---: |
| Bane only | 1 | 81 | 211 |
| Boon only | 46 | 46 | 124 |
| Both | 101 | 101 | 267 |
| Total | 148 | 228 | 602 |

There are 57 names across 34 placement slots. Of these, 23 names always give Banes alone and one can do so. The 81 Bane-only outcomes represent 61 distinct sets of effects because locations can share mechanics. Across all names there are 204 distinct sets including Magnitudes and 187 ignoring Magnitudes. The 19 Interactable names inherit the original 13 Interactable slots.

### Local alternatives

Choose one option from each effect column with equal weights within that column. All listed effects have Magnitude 5. A dash leaves out the second effect. The original source determines the legal columns, drainage, guardian rules and targeting.

| Theme or field | Original source | Bane-only alternative | First effect | Second effect |
| --- | --- | --- | --- | --- |
| Haunted Bells | Felt Baffles | Broken Peal | Hinder Reaction / Hinder Action | — |
| Haunted Bells | Mourning Rope | Tangled Ropes | Hinder Action / Hinder Attack | Hinder Defend / Hinder Reaction |
| Haunted Bells | Drowned Choir | Keening Flood | Recurring Psychic | — / Hinder Reaction / Hinder Bolster / Reduce Boon |
| Rootbound Nave | Pollen Arch | Blight Spores | Reduce Recover / Amplify Bane | — |
| Rootbound Nave | Grafted Font | Rotten Font | Hinder Recover / Reduce Recover | Amplify Bane / Reduce Boon |
| Rootbound Nave | Drifting Briars | Drowned Thorns | Recurring Piercing | — / Hinder Defend / Reduce Recover / Amplify Bane |
| Broken Wards | Bleeding Script | Fading Script | Reduce Boon / Hinder Bolster | — |
| Broken Wards | Inverted Rune | Riven Sigil | Amplify Bane / Reduce Boon | Hinder Defend / Hinder Reaction |
| Broken Wards | Ink Reflection | Black Ink | Blind / Hinder Bolster | Amplify Bane / Reduce Recover |
| Steamworks | Scalding Haze | Piston Shock | Hinder Action / Hinder Defend | — |
| Steamworks | Shrieking Valve | Steam Leak | Blind | Hinder Defend / Hinder Reaction / Reduce Recover / Reduce Boon |
| Steamworks | Boiling Runoff | Scalding Drain | Recurring Fire | — / Blind / Hinder Defend / Reduce Recover |
| Shattered Glass | Focusing Lens | Split Lens | Hinder Attack / Blind | — |
| Shattered Glass | Glass Rain | Razor Shower | Recurring Slashing | — / Hinder Attack / Hinder Defend / Hinder Recover |
| Shattered Glass | Glare Pool | False Depths | Blind / Hinder Attack | Hinder Reaction / Amplify Bane |
| Chain Hoists | Swinging Gantry | Loose Planks | Hinder Defend / Hinder Reaction | — |
| Chain Hoists | Plunging Weights | Falling Iron | Recurring Bludgeoning | — / Hinder Action / Hinder Reaction / Hinder Defend |
| Chain Hoists | Haul Chain | Snapped Chain | Hinder Defend / Hinder Reaction | Hinder Action / Reduce Recover |
| Riverside Plaza | Drill Lines | Loose Cobbles | Hinder Defend / Hinder Attack | — / Amplify Bane |
| Windmill Hills | Ridge Gusts | Crosswind | Hinder Attack / Hinder Reaction | Hinder Bolster / Reduce Boon |
| Ferry Crossing | Bow Spray | Salt Spray | Blind | — / Hinder Defend / Hinder Recover / Amplify Bane |
| Autumn Weir | Leaf Eddies | Undertow | Hinder Action / Hinder Defend | Reduce Recover / Reduce Boon |
| Ember Foundry | Sparking Flue | Cinder Vent | Recurring Fire | Hinder Action / Hinder Reaction / Hinder Attack / Amplify Bane |

## Checks

Run `node scripts/zone-study/release.mjs 256` for seeds 0–255. The overworld includes a high-BP replacement sweep. The dungeon sample includes repeat visits. All 76,888 encounter plans matched the original placement study, including the clear results and column layouts. The table counts sites before drainage.

| Encounters | Tested | With a Zone in both versions | Bane only in 0.8.21 | Boon only in 0.8.21 | Both in 0.8.21 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Overworld | 49,152 | 7,410 | 1,436 | 3,821 | 2,153 |
| Optional dungeon | 23,640 | 6,006 | 1,468 | 2,533 | 2,005 |
| Required guardian | 4,096 | 436 | 93 | 222 | 121 |
| Total | 76,888 | 13,852 | 2,997 | 6,576 | 4,279 |

With the previous effect draws those same sites yielded 104 Bane-only, 6,576 Boon-only and 7,172 mixed results. The share of affected encounters with only Banes rose from 0.75% to 21.64%. These figures depend on the sample and the route. All 2,450 repeat appearances within a visit matched their first definition. Drainage cleared 339 sources. The sample reached 220 of 228 outcomes. Additional dungeon visits and overworld replacements reached all 228.

Run `node scripts/zone-study/variants.mjs --hazards` for the 80 new outcomes on 208 layouts. Checks covered 316 one-AP exits, 96 turn-start pulses, 104 valid Remove probes and 254 rejected targets. All 80 combat replays matched their original logs and state across 1,524 choices. In 80 paired fights using the same Builds, layout and starting seed, the scripted player won 37 with the earlier effects and 35 with the new hazards. Six outcomes changed. This checks that the effects matter and the fights finish. It does not estimate the human win rate.

[Generation tests](../tests/zone-hazards.test.ts) cover guardian limits, seed reachability, old saves, placement and removal. [Desktop and phone checks](../tests/zones.spec.ts) inspect Cinder Vent, target it with Unweave, remove Recurring Fire from II and IV and confirm Hinder Action remains after reload.
