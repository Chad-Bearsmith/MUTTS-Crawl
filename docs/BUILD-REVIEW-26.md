# Build Review 26 · Mandatory Tags

**Playtest 0.8.15** applies the [SRD 38 Upgrade exception](../SOURCES.md#skill-advancement-update) to Improvement and Fusion. The designer extended it to Tag Rewards in Crawl. The change covers both the player and Skills owned by Independents.

## What a player sees

A paired offer occupies one choice. The preview shows both Tags and the resulting value. The player can decline the offer, and accepting both Tags prompts for Evolution once.

| Route | Example | Result |
| --- | --- | --- |
| Improvement | Steal Luck gains [Attack] + [Void] | A Reaction that could remove a Boon can now inflict Damage. A Bane can also satisfy [Attack]. |
| Fusion | Steal Luck gains [Attack] + [Fire] | With 25 BP gained, Total rises from 80 to 90. Declining the pair gives 105. |
| Victory | Cross Stitch gains [Bolster] + [Amplify Remove Bane] | Both Tags are funded. BP rises from 100 to 115 and Total stays 50. |
| Removal | Shard Knife loses [Attack] + [Slashing] | [Remove Boon] remains. A 4 BP Improvement and the refunded 15 BP raise Total from 45 to 64. |

## Limits and pricing

- The ordinary Upgrade permits an addition, a removal or one of each. Only a missing mandatory requirement permits **one** further addition or removal. A pair can accompany the ordinary change in the opposite direction. Two additions plus two removals exceed the limit.
- Check the retained Tags, offer a valid way to satisfy the missing requirement and recompile the complete Skill. A conflict, a cost saving or a tactical preference cannot authorize an extra change. Reject invalid dependencies, cascades and negative Tag totals. Use the existing Total, Static Magnitude, remainder and Threshold rules.
- A Tag Reward never removes a purchase. Grant each added Tag’s absolute price, keeping the existing Damage pricing and funded Restriction rules. For example, [Cooldown 1 Activation] and [Activated] together grant 20 BP even though their prices offset each other. Recalculate the full purchase once.
- Rank supported effects ahead of unrelated options. Check shared recipients before adding a new role. An ally-protecting Sea Wall should not gain an Attack against its protected recipient. An [Attack] has to change a compatible Skill, so it appeared less often than [Bolster].
- New saves use `crawl-64-v4` within `journey-v17`. Earlier supported Journeys retain their own generator so saved menu indices keep their meaning. Reconstruct required changes from the selected offers and removal choices during replay.

## Checks

The [seeded sample](../scripts/review25/check.ts) confirmed 15,360 choices across all 64 starting archetypes. Each tracked choice was applied to a copy through the actual purchase command. Counts describe these generated menus. Victory drop probabilities were unchanged.

| Source | Choices | Paired | New Attack | New Bolster |
| --- | ---: | ---: | ---: | ---: |
| Improvement | 4,704 | 234 | 2 | 87 |
| Fusion | 4,512 | 217 | 3 | 80 |
| Funded Tag Reward | 6,144 | 290 | 1 | 78 |
| **Total** | **15,360** | **741** | **6** | **245** |

The sample included 200 choices for Skills held by Independents, 10 of them paired. It also checked 3,072 declines. The starter sample confirmed 159 primary Tag definitions. With [prepared specialist cases](../scripts/review25/contexts.ts), 169 of 171 had a confirmed example. [Control] and [Versatile] remain excluded. Coverage counts definitions once and does not exhaust every binding or possible Build.

The [combat check](../scripts/review25/play.ts) applied 384 Tag Rewards and 392 Upgrades across the 64 parties. All 64 solo and 64 two-foe encounters finished within the decision limit, with 1,915 decisions and 828 chosen Skill uses. [Rules tests](../tests/review26.test.ts) cover actual declarations, pricing, removal, alternate Rewards, decline and save replay. [Browser tests](../tests/interface.spec.ts) exercise Fusion and exchange confirmation at native size and a victory Reward on a landscape phone.

## Reproduction

Run with Node 24 from the repository root. The shared scripts use the current generator by default. [Review 25](BUILD-REVIEW-25.md) documents the prior generator.

```sh
node scripts/review25/check.ts 4 /tmp/review26-draws.json
node scripts/review25/contexts.ts /tmp/review26-contexts.json
node scripts/review25/play.ts
node --test --test-isolation=none tests/review26.test.ts
npm run build
npm run test:browser -- -g 'Review 26'
```
