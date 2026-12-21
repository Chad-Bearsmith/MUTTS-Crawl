# Build Review 30 · Selections, Markets and Environmental Zones

## Playtest 0.8.18

**SRD 40–41.** A normal Skill locks selections before its roll. [Delay] and [Delayed N] let the user declare before rolling whether to lock targets and selections together now or at release. The latter uses the conditions present at release. The initial roll keeps applicable penalties and Disadvantage. Critical effects occur on use. An ordinary flexible Remove may select nothing. [Remove X] selects its named match when eligible. [Multiremoval] permits multiple selections for each recipient.

[Automatic] immediately selects every eligible target and every eligible match, even with [Delayed N]. In a reproduced case, a funded [Automatic] on Silver Back defended but skipped Blind and Hinder. It now resolves all three effects and leaves Boost alone. The selection rules never allow a protected environmental copy to be picked off an occupant.

**Town Markets.** All towns refill once when the dungeon objective registers a completion. Surviving a fight, defeating a guardian, leaving early, using the return lift, resting, training or selling does not trigger another refill. The town seed still differentiates shelves. The stock cycle and the permanent Skill inputs used to tailor the offers stay fixed between clears. Combat payouts and bonuses still use victories. A dungeon merchant keeps its own sale slots for that floor during the visit. Re-entry creates another dungeon.

**Save checks.** A v17 save records the command boundary for these rules, never a supplied inventory or dice result. An older command log replays purchases and Automatic outcomes under its original rules. Resume keeps the current offers and sold slots. Subsequent choices use the new rules. [Regression cases](../tests/review30.test.ts) cover partial and mixed histories, a real town purchase, a trader and a clear before the return lift. [The Journey suite](../tests/journey.test.ts) also checks stock after Fusion.

## Environmental Zones · for review only

The live generator currently produces one setup, Mist with [Blind] 5 in one of five Combat Zones in undrained Belfry and Kiln fights. Drainage clears it for the floor. The overworld has no combat terrain roll. A small label under the numeral can share space with the occupant count. The battle menu also lists Mist. The rules engine already supports independent sources, multiple effects, noncontiguous columns and overlaps.

### Proposed first pool

Keep the effects and placements from the designer’s examples in the first study. A single source can have interesting positional choices without stacking hazards. Keep clear encounters. Try the following local pools alongside the matching approved art.

| Place | Possible sources | Choice in play |
| --- | --- | --- |
| Flooded Belfry | Mist, Healing Spring, Labyrinth | Accept an AP cost on the flanks or contest the center |
| Sunken Kiln | Mist, Exposed Wires, Healing Spring | Trade positioning against damage or recovery at turn start |
| Windmill Hills | Thick Roots, Thick Canopy, Hunting Ground | Spend AP, exploit cover or fight under a shared Attack bonus |
| Riverside | Healing Spring, Thick Roots, Hunting Ground | Control the crossing or benefit from a faster fight |

For the first pilot keep one named source at most. Use an encounter-specific random stream independent of dice, loot, Build generation and map generation. Keep the setup on retries and reloads. Check placement against legal deployment, including Enemy and Independent placement. Reserve a clear landing before admitting a Bane. A mandatory encounter must also retain usable counterplay after deployment. Honor the floor drain for Mist and water-driven sources. A Battle Log entry should record the actual result of drainage or removal. Preserve existing encounter recipes in old histories.

### What the examples change

| Source | Zones | Effect | Recommendation |
| --- | --- | --- | --- |
| Healing Spring | III | [Regenerate] 10 | A contested center. Test low-damage stalemates. Healing starts on the occupant’s turn. |
| Exposed Wires | I, V | [Recurring Electric] 10 | An edge hazard. Entering it does not immediately deal damage. |
| Thick Canopy | I, III, V | [Blind] 10 and [Amplify Hidden] 10 | Helps a Hidden effect applied there. It never grants Hidden on its own. |
| Hunting Ground | I–V | [Boost Attack] 10 | Occasional whole-field rule for both sides. Repeated Attack boosts do not simply add together. |
| Thick Roots | II, IV | [Compel Trip] 5 | An AP cost in two crossing lanes. |
| Labyrinth | I, II, IV, V | [Compel Lost] 5 | One clear column. Exclude it when the center is unavailable. |
| Starlight Trap | II, IV | [Recurring Radiant] 10 | First candidate for removable hazards. |
| Whispering Trap | I–III | [Compel Listen] 5 | A removable AP cost with a clear flank. |
| Corrosive Trap | I, V | [Recurring Acid] 5 and [Hinder] 5 | Test removing one effect while the other stays on both edges. |
| Tendrils | I, II, IV, V | [Hinder Action] 10 and [Hinder Reaction] 10 | A high-pressure center fight. Require a clear approach. |
| Sticky Trap | II, IV | [Immobile] 1 | Hold until a usable escape route or an effective source removal is guaranteed. |

The final five sources are [Interactable]. The three Compel names share one Crawl rule. An affected actor pays 1 AP before acting when able, once for all Compels that turn. Environmental Magnitudes persist while occupied. A magnitude of 5 does not mean 5 AP.

### Before enabling generation

1. Read the actual active sources in deployment, battle, preview and the log. Give affected columns a persistent, readable label. Show the source name, exact Tags and Magnitudes, affected numerals and [Interactable] status. Keep the current actor, target, count and selection controls. Avoid flashing, new symbols or full-column effects. Keep the notice separate from the Zone button’s existing action.
2. Make the same legal source targets available to the player and Enemy in the ordinary, multi-target and delayed pickers. The headless engine exposes a shared source to compatible Remove Skills. The current menu builds candidates from combatants. The proxy must never appear as a creature or require a portrait. Reducing an effect updates every covered column. Remove the label only when the last effect is gone.
3. Evaluate Enemy decisions using actual benefits, risks, recurring timing and effective per-actor adjustments. The current scoring sums raw Bane and Boon Magnitudes. That can make Canopy look neutral even when no Hidden source exists. Keep the Steam Crab’s Mist dependency specific to Mist.
4. Test real starting Builds, solo guardians, groups and Independents. Check stalled turns, reachable targets, unavoidable AP loss, healing loops, save replay and mobile readability. A legal configuration alone does not establish balance.

### Reproduce the feasibility check

Run `node scripts/review30/zones.mjs`. The script is separate from the playable build. It checks the 11 supplied examples across all 31 nonempty subsets of five columns (341 combinations), seven authored layouts, entry and exit, effect timing and all five shared-source removals. Two ordinary moves of one Zone each stayed blocked by Sticky Trap. Moving two Zones in a single effect advanced one.

The illustrative sampler exercised four local pools × 1,000 seeds × 31 possible occupancy masks with at least one open column. All 124,000 trials repeated exactly. 31,992 were clear, including rejected placements. Every admitted Bane left a legal unaffected starting column in the simulated mask. These are placement tests. They do not simulate combat outcomes or establish final rates.
