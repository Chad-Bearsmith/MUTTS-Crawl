# Build Review 32 · Environmental Zone archetypes

**MUTTS Crawl 0.8.20** · [How to play](GUIDE.md) · [Placement and theme rules](ENVIRONMENTAL-ZONES.md)

### Learn it once per visit

Step under a **Sparking Flue** and the sparks still cause 5 Degrees of Fire Damage at the start of your turn. The reason to take that risk changes. One flue helps you land an Attack. Another rewards receiving a Boon. If you can Remove the Fire, everyone in the affected columns can use the surviving benefit. An Enemy can take it away, too.

In a dungeon, check **EZ** the first time you see a name. If you see it again during this visit, its original effects, Magnitudes and timing are the same. The columns can move. A source you dismantled in one fight starts intact in another. A new Expedition or replacement overworld Enemy gets a fresh draw, which can repeat by chance.

### What varies

| Counting method | Fixed effects in 0.8.19 | Procedural effects in 0.8.20 |
| --- | ---: | ---: |
| Named sources | 34 | 34 |
| Outcomes counted within each name | 34 | 148 |
| Distinct sets of conditions and Magnitudes across all names | 30 | 144 |
| Distinct sets of conditions ignoring Magnitudes | 29 | 127 |
| Named outcomes with column layouts | 91 | 394 |

The two middle comparisons ignore the order of the effects, the artwork, the name, the layout, water and interaction flags. They retain the X binding, so Boost Defend and Boost Reaction have different signatures. Some characters can use both in exactly the same way. These counts measure rules differences. The actual decisions depend on the combatants and their Skills.

### How a roll works

1. Draw the theme, lead, pool, occurrence and legal placements under the [existing constraints](ENVIRONMENTAL-ZONES.md#how-the-generator-chooses). The configured chances remain 15% outside, 25% for optional dungeon fights and 10% for mandatory guardians. Each archetype has the same weight as before, regardless of how many variants it can produce.
2. Give each dungeon archetype in the pool two independent draws keyed by Journey seed, entrance, visit, location, archetype ID and effect slot. Overworld draws use the site’s current encounter seed, location, ID and slot. These draws use a separate key from the map, opponents, loot and combat dice.
3. Pick one option from each column in the table below. Choices in a cell have equal weight. A fixed cell preserves an anchor. An empty companion leaves a single effect. Combining the two slots yields four or six outcomes per archetype. The first option in both cells recreates the original.
4. Apply the whole result to every covered column. Apply the same rules to both sides and Independents. Resolve stacking, turn starts, movement, drainage and Remove through the usual combat engine. The Enemy estimates its own usable rolls and recovery, including changes to existing Regenerate and the limit imposed by current Damage.

For example, **Pollen Arch** offers three benefits and two costs. Boost Recover helps a caster succeed. Amplify Recover helps the recipient, even when someone else casts the Skill. Either can expose an occupant to stronger Banes or weaker Boons. That distinction matters when deciding where to stand.

### Effect choices

Each slash separates alternatives. The number after the condition is its Magnitude. A dash means no companion. See the [location tables](ENVIRONMENTAL-ZONES.md#flooded-belfry) for columns, drainage, guardian eligibility and which 13 sources are Interactable.

#### Flooded Belfry

| Theme or field | Archetype | First effect | Second effect |
| --- | --- | --- | --- |
| Haunted Bells | Answering Bronze | Boost Reaction 5 | — / Reduce Bane 5 / Boost Bolster 5 / Boost Recover 5 |
| Haunted Bells | Felt Baffles | Hidden 5 | Hinder Reaction 5 / Hinder Action 5 / Hinder Bolster 5 / Hinder Attack 5 |
| Haunted Bells | Mourning Rope | Hinder Action 5 / Hinder Bolster 5 / Hinder Recover 5 | Boost Defend 10 / Boost Reaction 10 |
| Haunted Bells | Drowned Choir | Recurring Psychic 5 | Boost Attack 10 / Boost Action 10 / Boost Bolster 10 / Amplify Boon 10 |
| Rootbound Nave | Bark Rampart | Boost Defend 5 | — / Hidden 5 / Boost Recover 5 / Reduce Bane 5 |
| Rootbound Nave | Pollen Arch | Boost Action 5 / Boost Recover 5 / Amplify Recover 5 | Amplify Bane 5 / Reduce Boon 5 |
| Rootbound Nave | Grafted Font | Regenerate 5 | Hinder Defend 5 / Hinder Action 5 / Amplify Bane 5 / Hinder Attack 5 |
| Rootbound Nave | Drifting Briars | Recurring Piercing 5 | Amplify Boon 10 / Boost Bolster 10 / Boost Recover 10 / Hidden 10 |
| Broken Wards | Lintel Seal | Reduce Bane 5 | — / Amplify Boon 5 / Hidden 5 / Boost Remove 5 |
| Broken Wards | Bleeding Script | Amplify Boon 5 / Boost Bolster 5 | Amplify Bane 5 / Hinder Recover 5 |
| Broken Wards | Inverted Rune | Boost Attack 10 / Boost Action 10 / Boost Reaction 10 | Reduce Boon 10 / Amplify Bane 10 |
| Broken Wards | Ink Reflection | Boost Bolster 10 / Amplify Boon 10 / Boost Recover 10 | Hinder Defend 5 / Hinder Reaction 5 |

#### Sunken Kiln

| Theme or field | Archetype | First effect | Second effect |
| --- | --- | --- | --- |
| Steamworks | Piston Rhythm | Boost Action 5 / Boost Bolster 5 | Reduce Bane 5 / Amplify Recover 5 |
| Steamworks | Scalding Haze | Blind 5 | — / Amplify Recover 5 / Boost Recover 5 / Amplify Boon 5 |
| Steamworks | Shrieking Valve | Blind 10 / Hinder Reaction 10 | Hidden 10 / Reduce Bane 10 |
| Steamworks | Boiling Runoff | Recurring Fire 5 | Reduce Bane 10 / Hidden 10 / Boost Defend 10 / Boost Recover 10 |
| Shattered Glass | Smoked Glass | Hidden 5 | — / Boost Attack 5 / Boost Reaction 5 / Boost Radiant 5 |
| Shattered Glass | Focusing Lens | Boost Attack 5 | Hinder Defend 5 / Hinder Reaction 5 / Amplify Bane 5 / Reduce Boon 5 |
| Shattered Glass | Glass Rain | Recurring Slashing 5 | Boost Reaction 10 / Boost Defend 10 / Hidden 10 / Boost Attack 10 |
| Shattered Glass | Glare Pool | Boost Defend 10 / Boost Reaction 10 | Blind 5 / Hinder Attack 5 |
| Chain Hoists | Signal Drum | Boost Attack 5 / Boost Action 5 | Boost Defend 5 / Boost Reaction 5 |
| Chain Hoists | Swinging Gantry | Boost Action 5 / Boost Bolster 5 | Hinder Reaction 5 / Reduce Recover 5 |
| Chain Hoists | Plunging Weights | Recurring Bludgeoning 5 | Boost Attack 10 / Boost Action 10 / Boost Defend 10 / Boost Reaction 10 |
| Chain Hoists | Haul Chain | Hinder Defend 10 | Boost Action 10 / Boost Attack 10 / Boost Bolster 10 / Boost Recover 10 |

#### Overworld

| Theme or field | Archetype | First effect | Second effect |
| --- | --- | --- | --- |
| Riverside Plaza | Drill Lines | Boost Attack 5 | Hinder Bolster 5 / Hinder Recover 5 / Hinder Remove 5 / Reduce Recover 5 |
| Riverside Plaza | Canvas Awnings | Hidden 5 | — / Boost Recover 5 / Amplify Boon 5 / Boost Bolster 5 |
| Windmill Hills | Signal Pennants | Boost Bolster 10 / Amplify Boon 10 | Boost Reaction 5 / Boost Defend 5 / Boost Attack 5 |
| Windmill Hills | Ridge Gusts | Boost Piercing 10 | Hinder Defend 5 / Hinder Reaction 5 / Amplify Bane 5 / Reduce Boon 5 |
| Ferry Crossing | Ferry Rails | Reduce Bane 5 | — / Boost Recover 5 / Amplify Recover 5 / Boost Attack 5 |
| Ferry Crossing | Bow Spray | Blind 5 | Boost Defend 5 / Boost Reaction 5 / Reduce Bane 5 / Boost Bolster 5 |
| Autumn Weir | Sluice Alarm | Boost Reaction 5 | — / Amplify Boon 5 / Boost Remove 5 / Amplify Recover 5 |
| Autumn Weir | Leaf Eddies | Amplify Boon 5 / Boost Bolster 5 / Amplify Recover 5 | Hinder Attack 5 / Hinder Defend 5 |
| Ember Foundry | Forge Shelter | Boost Defend 5 | — / Amplify Boon 5 / Boost Fire 5 / Boost Remove 5 |
| Ember Foundry | Sparking Flue | Recurring Fire 5 | Boost Bolster 10 / Amplify Boon 10 / Boost Action 10 / Boost Attack 10 |

### Adding or revising a combination

- Start with a cause and a reason to seek or leave the position. Keep the trigger, Damage type and Magnitude of any pulse. Each of the other effects must give either side a reason to care about the position.
- Check every pairing in the two columns. Do the effects support a plan or impose an intelligible trade? For example, Hinder Action would cancel the benefit of Drill Lines on an ordinary Attack Action. It is excluded. The actual costs there apply to support or healing.
- Keep at most two effects, with at most one Bane. Never introduce a Bane on a beneficial source or drop the only Bane from a hazardous one. Required fights draw mild options at Magnitude 5 without pulses. Every hazardous position must keep its adjacent exit.
- Compare names and bindings, ignoring numbers, within the same theme or local field. Avoid a second archetype that can roll the same combination there. Across locations, some familiarity is deliberate. Answering Bronze and Sluice Alarm can both grant Boost Reaction alone, with different layouts and companions.
- Use the [source definitions](../src/encounters/zones.ts), [effect choices](../src/encounters/zoneVariants.ts) and [site binding](../src/encounters/zonePlan.ts) together. Option order matters for replay. Change the generator version before altering any released draws.

### Verification

| Check | Observed result |
| --- | --- |
| 512 deterministic keys per archetype | Every listed outcome drawn. No repeated pairing within a theme or local field. |
| 64 Journey seeds, including high-BP replacement encounters | All 19,329 site and layout choices matched the approved placement study. 142 of 148 outcomes appeared. The 637 repeated appearances within a visit kept their definition. |
| Every outcome in every listed layout | 394 configurations, 410 one-AP exits, 104 correctly timed starts with a pulse, 263 legal effect removals and 500 rejected attempts on fixed scenery. |
| Matched fresh characters against Basic Foes | 148 pairs using the same character, foe, layout and starting seed for each pair. Both sets had 81 player wins. Two pairs changed winners in opposite directions. |
| Combat replay | All 148 generated fights reproduced the complete combat state and log across 2,796 recorded player decisions. |

The paired fights cover each outcome once, including original combinations. They test resolution and replay. A rare combination has the same weight here as a common one. The win counts are a check for large changes and do not estimate a player's campaign difficulty.

**Compatibility.** New Journeys use `crawl-64-v7` within the existing `journey-v17` format. The previous generator replays fixed effects. Earlier maps retain their original rules. The same seed 11, draft 1 and site 92 yield Sparking Flue in II and IV. Removing Recurring Fire leaves Amplify Boon 10 on v7 and Boost Bolster 10 on v6. The original site plan survives both removals.

Run the following from the repository root.

~~~sh
node --test --test-isolation=none tests/zone-variants.test.ts tests/zone-generation.test.ts tests/review31.test.ts
node scripts/zone-study/release.mjs 64
node scripts/zone-study/variants.mjs
npm run build
npm run test:browser -- tests/zones.spec.ts
~~~
