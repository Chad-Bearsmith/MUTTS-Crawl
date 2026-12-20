# Build Review 09 · Starting characters

**Approved.** The designer approved the starting character generator and its three-choice draft. This review did not publish a playtest.

The local starting draft for MUTTS Crawl now follows the [Skill & Build Design Guide](BUILD-DESIGN.md). This review covers fresh characters against one [Review 08 standard Basic Foe](BUILD-REVIEW-08.md). The local release build and review build use the same starting recipe. Existing enemy generation, encounter intelligence, costs, Rewards and Upgrades are unchanged.

## What a player can do

Seed 0 illustrates the three choices. These are actual Journey purchases. Plan names in this document are review labels. A player still sees six clickable Skill names, separate Universal Skills and a choice of three Builds.

- **Briar Knight** can close to one Zone for Blackthorn, letting the enemy risk Hook and Tear when it targets the knight. Against an opponent attacking from farther away, guard or close first. The short reach pays for a better hit.
- **Borrowed Hours** can spend AP on Wind the Clock for cover and Stamina, or take the immediate shot with Lost Time. Keep Time helps the Attack, Bolster and Defend. Pendulum supports Recover and Bolster. This setup can cost an attack in a short fight.
- **Orchard Keeper** grows a supply on a successful Windfall. The player can preserve one point for Thorn Hedge and the benefits of In Bloom, or spend more on Drink Deep. Missing the opener hurts, but another Windfall needs no stock.

Seed 6 adds a Beacon Keeper. Flicker supports a shot near the target using a free Reaction. It shares the owner's passives and guard. The owner retains a shot, guard and direct recovery without Flicker. The other two Independent plans offer protection and recovery. Each companion costs one 100 BP purchase, has its own 100 BP Skill financed by 100 FP and has an exploitable Damage weakness. None starts by hindering its own roll. No companion duplicates the owner's Attack.

## Construction and choice

[Generator](../src/rules/starters.ts) · [Rules checks](../src/rules/packages.ts) · [Encounter entry](../src/encounters/generate.ts) · [Tests](../tests/drafts.test.ts)

Each owner buys six 100 BP Skills, splits a separate 100 BP between Health and Stamina, and starts without personal Flaws. The Skill compiler prices every concrete binding. The starter check verifies funding, distinct choices, survivability and repeatable Damage. The game stores the seed and choice rather than adding records about plans. The original drafts used Journey v14 and encounter v8. The combined release uses Journey v15 and encounter v9. Earlier local revisions are incompatible.

A draw samples 24 plan and range combinations. One randomly selected plan anchors the draw. Each of the 253 pairs of remaining candidates competes on the smallest of the three pairwise differences in opener, defense, follow-up and reach. Ties and order use seeded draws. This adapts the guide's suggested all-trios search so rarer plans can enter the draft and an Independent can appear in only one slot. One in eight drafts on average gets an Independent. The three final plans are then compiled. Opponent, art and future rolls do not choose them.

One Action Attack is the default. Twin Chime puts two Damage options on that purchase. One opens a wounded heal, the other opens cover, and common Attack support affects both. Only two plans buy a second Action Attack. Town Crier has an unwounded-target Compel opener and a repeatable close strike. Seal Cutter has a mark at range and a short finisher gated by the actual mark. Briar Knight and Dusk Hunter get conditional counterattacks as Reactions. The player can decline any optional response. There is no paid Oppose competing with an ordinary shot. Neither Expertise nor Fatigue appears.

## The controlled comparison

The Review 08 benchmark sampled 16 characters in each slot. Each faced a fresh version of every standard plan in a separate fight. The combat seed, character seed, foe seed, choice, deployment preference, policy and Mist draw were retained for the first comparison. Decisions can consume dice differently. The same-policy benchmark includes the older policy's movement limitation. The subsequent runs explicitly change player decisions.

| Player sample | Build 1 | Build 2 | Build 3 | Wins | Share |
|---|---:|---:|---:|---:|---:|
| Previous starters, Review 08 policy | 51 | 6 | 6 | 63 / 480 | 13.1% |
| New starters, same policy | 91 | 79 | 108 | 278 / 480 | 57.9% |
| Same new starters, plan-aware play | 100 | 93 | 113 | 306 / 480 | 63.8% |
| Further 32 draws per slot, plan-aware play | 203 | 214 | 219 | 636 / 960 | 66.25% |

These are automated fights. Results from the ten opponents for one player draw share a Build and initial combat seed. The results do not estimate human win rates, and the draw per slot is small. The first policy prioritizes attacks, healing and guards. The second sometimes pays for setup, spends stock, chooses a note based on wounds, uses companions, closes when a conditional shot is unavailable and takes free counters. Neither script reads the opposing Build or future rolls.

## Equal exposure by plan

Twelve fresh draws per plan faced the same ten categories, one foe at a time. Half had a Mist Zone. All 2,280 fights ended. The result was **1,478 wins (64.8%)**, with 772 of 1,140 clear and 706 of 1,140 Mist fights won. The first ordinary round is Round 3 after deployment and the empty surprise round. Average terminal round was 4.73, or 2.73 ordinary rounds including the last. The longest ended in Round 21. Enemy Damage first increased in Round 3 in 1,905 fights. In 134 it never increased.

| Plan | Wins / 120 | No enemy Damage | Play and counterplay |
|---|---:|---:|---|
| Beacon Keeper | 68 | 6 | Keep Flicker near the target to support your shot. The pair shares protection and passive support. Outside the beam, the owner can still attack and heal. |
| Borrowed Hours | 71 | 11 | Spend an AP on cover and a better Stamina roll if there is time. Against immediate pressure, strike or heal first. Both passives help the defensive plan. |
| Briar Knight | 103 | 0 | Close the gap to invite a counter. A targeted Attack can open Hook and Tear. If the enemy stays away, advance under guard and bind your wounds. |
| Candle Tender | 77 | 7 | Trade your own Health for stronger hits. Recover before another burn becomes dangerous. Healing can give you cover, and injury opens the guard. |
| Dusk Hunter | 90 | 10 | Mark the quarry with Amplify. A marked foe targeting you opens a counter within two Zones. Fall back on Crouch if the mark is missing. |
| Gale Sailor | 102 | 1 | Use Full Sail to close and clear a Bane. Movement when wounded can heal you. Change Tack gives you a second way to move without giving up a strike. |
| Glass Diver | 81 | 5 | Strip a Boon while striking. Slip into position to strengthen your parry. A successful Silver Back can heal you through Pearl Diver. You can still strike a bare target. |
| Lock Warden | 74 | 5 | Latch stays alongside you and can defend when an Attack singles you out. Use Iron Gate when the second guard is unavailable. Both bodies benefit from the passives. |
| Moon Moth | 89 | 7 | Take the first shot under cover. Injury replaces the opening veil with a guard. Heal fully to reopen the veil or keep pressing while injured. |
| Orchard Keeper | 62 | 18 | Hit to grow a reserve. Keep a point for Thorn Hedge and the benefits of In Bloom, or spend more to heal. A missed first hit leaves the hedge unfunded. |
| Reed Piper | 62 | 6 | Echo can heal a wounded piper after a successful shot. Keep the pair within two Zones or pay for Lullaby directly. The owner still has a guard alone. |
| River Smith | 62 | 2 | Work the bellows before you need a guard. Quench spends stored heat to defend and cleanse. Temper competes for the same supply when you are wounded. |
| Seal Cutter | 64 | 13 | Mark the foe from a distance. Use the moving guard to get close enough to break the seal. If the mark falls off, reapply it before spending AP on the finisher. |
| Storm Glass | 69 | 8 | Plant a delayed Bane, then guard through the wait. Second Front can protect the next Stamina roll. If the fight will end soon, count only the immediate hit. |
| Thread Mender | 75 | 2 | A successful cut can mend a wound. A miss can conceal you instead. Keep Cross Stitch available for the next exchange. |
| Tide Reader | 73 | 26 | Land a Bane to earn cover and help your next Stamina roll. Catch the Tide supports Stamina directly. Early pressure is dangerous without a conventional guard. |
| Town Crier | 94 | 1 | Call out an unwounded foe from anywhere to threaten an AP loss. Move in while the call is unavailable. The primary blow does the sustained work. |
| Twin Chime | 79 | 6 | Choose the first Damage Tag for a chance to heal when wounded, or the second for cover. Both choices use the same Attack and the same Attack support. |
| Wind Dancer | 83 | 0 | Open with a step that can hide you. A moving guard can set up another Afterimage. This kit has no direct heal, so avoid trading hits. |

Across 12,566 primary declarations the raw 1 / 10 / 25 DoS rates were 79.7% / 71.8% / 55.3%. These use the effective Total and die after reversal, before critical choices and opposition. Enemy Damage increases totaled 312,124 against 15,391 AP quoted for declared Skills and ordinary movement, about 20.3 per AP. That includes counters, conditions, capped Damage and any other increases to the foe. It is a whole-fight measure. Critical waivers and AP penalties can change actual payment. Player Damage decreases totaled 93,762. The two most successful plans were Briar Knight and Gale Sailor. Both can turn incoming pressure into something useful. Tide Reader had 26 fights with no enemy Damage, including 20 with no primary declaration. Its lack of early protection is worth watching. All plans retain different risks. No target win rate was imposed.

Formation changes matter. In 120 paired trials per Detached plan, deploying together versus one Zone apart produced 68 versus 55 wins for Beacon Keeper and 64 versus 69 for Reed Piper. Both runs used the same owner deployment where a legal adjacent position existed. Lock Warden stays Anchored. Separate tests removed the companion and all stored resources before attempting a strike.

## How much variety was observed?

The [audit](../scripts/review09-audit.mjs) repeats the guide's 2,048 seeds and checks all three offers each time.

- Of 6,144 Builds, 5,495 used one Action Attack and 649 used two. An Independent appeared in 257 drafts. All 6,144 pairs within the drafts had disjoint Skill names. 904 pairs shared at least one identical printed Tag list. For slots two and three the count fell from 1,186 to 291 of 2,048.
- Ignoring Skill ordering, names and Universal split yielded 3,673 concrete binding combinations. Also replacing the primary Damage types and linked references with placeholders and merging custom resource names and Compel phrases left **2,034**. This is a structural count. Different windows, conditional effects and passive selections can still play similarly.
- The 19 plans exercised all 75 active Skill positions in the equal-exposure sample, counting a position once per plan and including companion responses. The first five uses or walks yielded 478 sequences after collapsing names and elements, retaining acting body, primary versus other action versus reaction, effect families and whether a free use was declared. Shorter fights keep their shorter sequences. The most common sequence accounted for 60 fights. 977 opened the recorded sequence with the primary Attack. Neither this measure nor the binding count establishes 2,000 distinct strategies.
- 64,320 declarations covered both Damage choices when available, two wound scenarios, five starting gaps and a partner absent. The movement budget assumes an unobstructed approach to the nearest legal Zone. Of 30,720 distances, 21,693 already had reach, 4,868 needed one step, 3,023 needed two and 1,136 needed three. At two AP an approach of two or three steps can delay the hit to another turn. Against a bare adjacent target the effective opening Total ranged from 52 to 77 with Advantage. Enumerating the game's 100 dice yielded 63–86% for 10 DoS. Every plan also passed a forced miss followed by a legal one-AP retry. Passive support can deplete in combat.

## What changed during review

The first draft won 288 of 480 on the controlled comparison. The revised draft gave up ten of those aggregate wins. Revisions addressed weak choices and identity instead of selecting the highest mean. Glass Diver originally resembled Gale Sailor. The revised design strips protection, parries and heals. A trigger on someone else's Defend caused zero heals in a 40-fight check. Changing it to the owner's Defend yielded 60 healing declarations in the repeat. Seal Cutter now has longer reach and a moving guard to close for the finisher. The smith can replenish without tying the resource to movement. Tide Reader gets initiative support.

The play script also treated an unavailable conditional shot as if it still covered the field. In combat seed 2723155265 against Kiln, Town Crier did not declare its primary at all and lost at Round 48. Checking actual opportunities before ending the turn gave it three primary uses and a win at Round 4. This was a testing correction. All enemy decisions were retained.

## Reproduction

Run from the repository root with Node 24. Each combat command prints one JSON record per fight. Use a separate output for each.

```sh
node scripts/review09-audit.mjs
node scripts/review09.mjs 16 0 matched tactical
node scripts/review09.mjs 16 0 matched informed
node scripts/review09.mjs 32 16 matched informed
node scripts/review09.mjs 12 0 matrix informed
node scripts/review09.mjs 12 0 partners informed together
node scripts/review09.mjs 12 0 partners informed apart
```

The historical result comes from [Review 08](BUILD-REVIEW-08.md). The combined playtest includes situational opponents when travelling. The automated comparison explicitly supplies only standard Basic Foes. No higher-tier balance study, campaign balance change or publication is part of this review.
