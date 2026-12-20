# Build Review 07 · Situational Mechanics and Enemy Intelligence

**Approved for the next playtest.** Use these situational encounters and Enemy decisions alongside [Review 08 standard Enemies](BUILD-REVIEW-08.md) and [Review 09 starting characters](BUILD-REVIEW-09.md). Keep Steam Crab unchanged. Higher-tier balance and the full Rewards and Upgrades review remain separate.

The original study below used fbc2f1f and the Review 07 starter examples. The combined playtest uses `npm run dev`. Its Journey checks use the current starting characters. The original examples remain available in the focused matrix and audit.

## Scope

Remove Fatigue from Crawl altogether. Exclude Reduce Fatigue and Amplify Fatigue, wrapped purchases, custom condition aliases, imported encounter conditions, environmental sources and Rest effects. The SRD 35 reference and isolated tabletop examples stay intact. A healthy character has no Health roll. Rewards and Upgrades await a separate review. The only new offer change here excludes Fatigue.

Every Journey starts with three different roles drawn from nine solo and four Independent designs. One draw in eight puts one companion role in the nine-card pool before drawing three. This gives each offered card a 1 in 72 chance of including an Independent. The sampled 3,072 cards included 42. Each character has six 100 BP Skills and 100 Universal BP. Personal Flaws never fund a starter. Independent Flaws pay only for that Independent's own Skill.

A Journey still faces one Enemy owner. Two Puppeteers have separate Elite and Boss versions. Each pays for its own two Summons. Both share the same draw slot before choosing a variant. The draft and opponent generator use local streams. An eligible special matchup has a 1 in 2 draw, with one quarter for the other review family and one quarter for the standard generator. Without a conditional matchup, the ordinary generator gets three quarters. These are testing weights. No encounter changes its loadout after the fight starts.

## Checks before selecting a specialist

| Encounter | Required opportunity | What happens when the window is closed |
|---|---|---|
| Dissonant Cantor | The party has Support. It can interrupt a viable Support for free. | Keep Wrong Note and Defend. A singer can use Falling Reed against an incoming Attack even without Oppose. |
| Steam Crab | An active Mist Zone. Drain the dungeon and it leaves the pool. | Move clear of a dangerous blast. A cluster offers one Zone with multiple targets. |
| Glasswing Examiner | An active Hidden source and a Damage Tag to bind. | Keep a normal Attack. Break the Pattern can observe the Boon without being targeted. |
| Dawn Optician | The party can inflict Blind with an Attack. Environmental Blind alone is ineligible. | Attack normally. When a removable Blind exists, Wash Eyes can trigger Find the Path. |
| Wax Sentinel | A supported incoming Damage type and a flexible dispel. | Preserve the Permanent core. Wounds enable a removable second layer. Wax Spike also tests the player's dispel resistance. |
| Night Heron | Ordinary Foe. Provides Blind and a removable Hidden Boon. | Has a repeatable close and medium range Attack. |
| Twin and Salt Puppeteers | Only an Elite or Boss can receive these packages. | The owner still attacks and heals without a Summon. Each child supplies a different Reaction. |

## Decisions and safeguards

The engine exposes legal declarations, costs and recipients without spending a roll. The Enemy compares actual targets within a Zone, estimates positive Degrees across all 100 rolls, checks nearby movement, prices AP and self-risk and evaluates every eligible observer. It does not read future dice. This is a heuristic. It does not plan an entire future Round. A successful Remove follow-up needs a successful effect. Optional Remove still allows an empty selection, and named Remove reserves the matching conditions automatically.

At zero AP a singer can Support Stamina, an opponent can Oppose the Support and the singer can react if targeted. The Passenger can use an innate Automatic response on its own Health roll after Defeat. Defeating the player still leads to Death or Consequence. Unlucky is confined to Crooked Draw. Switch-on Damage appears in the selection label. Withdrawal, activation, general Summon growth and named Summon growth are separate decisions.

The new combat logic changes replay indices. The original review used a separate namespace. The combined release uses `journey-v15`. Earlier Journey files remain available through Manage Saves for export or deletion. No migration is attempted.

## Reproduce

Use Node 24 and the dependencies from the lockfile.

```sh
npm run dev -- --mode review07
node scripts/review07.mjs audit 1024 audit.json
node scripts/review07.mjs matrix 32 matrix.json
node scripts/review07.mjs spacing 32 spacing.json
node scripts/review07.mjs journey 30 journey.json
node --test --test-isolation=none tests/situations.test.ts
```

- The [generator](../src/encounters/situations.ts) and [decision policy](../src/encounters/tactics.ts) are separate. The [focused tests](../tests/situations.test.ts) list all 43 situational IDs. Each appeared in a funded Build. This checks construction, while the fight and snapshot tests check behavior.
- The matrix plays 20 deliberately matched pairs for 32 seeds each. The test player favors the studied mechanic. The Enemy decides unaided. All 640 fights finished, with a maximum of 32 Rounds. The earlier Needle Walker and Steam Crab stalemate at seed 3044357878 exposed two range errors. Test the blind spot for a close shot and the risk of a shared blast Zone separately.
- The player won 148 of 384 Basic Foe fights, zero of 192 Elite fights and zero of 64 Boss fights. The second run redeployed four companion Builds one Zone apart against the same Steam Crab draws. Combined wins changed from 13 to 17 in 128 fights. Lifeboat Keeper moved from zero to five wins. This script favors triggering rescues and consumes AP on them. These results flag difficult matchups. They cannot predict human win rates.
- Journey seeds 0–29 covered ten overworld fights and ten in each dungeon, half with the Mist lifted. All 150 encode and restore comparisons matched. Nine runs reached the clear and Training boundary. In separate Elite encounters, seed 0 restored three Inherited copies and seed 12 restored two Inherited Only copies after the Gull was summoned. The named growth measured 5 in each.
- Before adopting the preview pool, test Elites and Bosses against characters at the progression level where they actually meet. Compare multiple human strategies and verify Steam Crab against companion parties. No difficulty or budget changes follow from the stress sample alone.
