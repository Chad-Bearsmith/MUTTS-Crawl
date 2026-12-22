# Build Review 41 · Independent Skill variety

**Approved for 0.8.26.** The expanded generator applies to new Journeys. Existing saves regenerate their original purchases, choices and history.

## How often do the Tags appear?

In 0.8.25, no new starting or rewarded Independent comes with [Autonomous N] [Self-Directed]. Players can acquire the combination through progression. The game does not track how often they do.

The 0.8.26 generator keeps the original chance of seeing an Independent. It gives some a paid Action and their own AP. The rest open with a Reaction that has a free use or is Innate.

| Source | New Independents sampled | Autonomous 1 | Autonomous 2 | Either, with Self-Directed |
|---|---:|---:|---:|---:|
| Starting Builds | 12,000 | 2,552 | 0 | 21.3% |
| Reward cards | 12,000 | 2,327 | 392 | 22.7% |

- **Starting choice.** One in eight three-Build drafts includes an Independent. That makes this combination available in roughly one in 38 drafts. The player still chooses a Build.
- **Victory.** One in 200 ordinary victory rolls offers an Independent. Of 6,000 such two-card offers, 2,471 included at least one self-directed option (41.2%) and 248 offered two different self-directed jobs. At the tested tier mix, that translates to about one in 486 ordinary victory rolls. This is an offer rate. It cannot tell us how often players recruit one.
- **Second AP.** Only Reward bodies of at least 175 BP can roll two AP at creation. That option appeared on 392 of 8,000 eligible-tier cards (4.9%). Later player-directed growth follows the existing rules.

The Reward sample uses 1,000 seed-selected owners and gives all 12 Enemy packages equal weight. Real play will have a different tier mix. The starting sample uses successive seeded drafts until it has 12,000 Independents. Both comparisons reuse the same inputs for the previous generator.

## What changes on a turn?

[Autonomous N] supplies N AP when the owner’s turn begins. Unspent AP expire at the next grant. A mid-turn deployment or recovery can grant AP only once that turn. [Self-Directed] prevents borrowing the owner’s AP. The player still chooses the action and target. The body can act even if the owner is Defeated, subject to the combat state and normal legal targets.

| Body at 100 BP | Tag cost | Body Total | Base Defeat Threshold |
|---|---:|---:|---:|
| Independent | 50 | 50 | 150 |
| Independent, Autonomous 1, Self-Directed | 75 | 25 | 75 |
| Same pair and Anchored | 65 | 35 | 105 |

Shared Health effects can increase these Thresholds. Each Independent’s defining Skill is separately funded by its own Flaws. Buying AP reduces durability and preserves that Skill’s budget.

**Wisp and the Sun Shepherd.** Seed 1457684129, Build 3. In 0.8.25, Wisp’s Flare supports Sun Mark. In 0.8.26, Wisp can spend its own AP on Crack the Shell before Sun Mark. It can remove a Boon, apply Amplify Radiant and impose Misfortune Defend. Shared Boost Attack raises the roll from 65 to 73. Wisp has five Charges, a Threshold of 96 with Shared Health, and a growing weakness to Fire. The owner can still spend both AP. Other seeds retain Flare or give Wisp a response to an initial miss or hit.

**Saber Keeper or Saber Tender.** Wheelwright, seed 1936384785, Build 2, Basic Foe Reward seed 1213536026. Both choices bring one AP. Keeper supplies Momentum the owner can spend, plus Boost Stamina. Tender heals and repositions a wounded ally. This is a choice between sustaining the owner’s resource cycle and having an emergency exit.

**Quill Hound.** Thread Mender, seed 3620080634, Build 2, Reward seed 3713684017. A failed Piercing attempt can open Take the Trail against its recipient. Its first use each round can be free. It has six Charges. The owner can decide whether a particular miss is worth one. The response must follow the matching trigger and target the recipient of the failure.

## How much variety is there?

All eight starting partnerships remain. Seven can open in four ways and Flicker in five, giving 33 owner and signature pairings across 25 distinct named Skills. Rewards expand from five roles to 34. The two cards on one new Independent offer come from different tactical families. New Skills awarded to an existing Independent can also draw from the expanded pool when compatible with its AP and positioning.

| Decision | Reward roles |
|---|---|
| Guard or intercept | Warden, Bell, Bastion, Mantle, Scabbard |
| Heal or regenerate | Nurse, Diver, Herbalist, Piper, Tender |
| Support a roll | Guide, Seer, Chorus |
| Provide Boons and resources | Drummer, Censer, Standard, Keeper |
| Change position | Ferryman, Skiff, Heron |
| Counter a hit, miss or threat | Thorn, Mirror, Kite, Rook |
| Follow a matching shot | Hound, Adder, Lantern |
| Disrupt a foe | Moth, Magpie, Siren, Chanter |
| Prepare or sustain pressure | Sapper, Spinner, Harrier |

| Observed across the same 24,000 purchases | 0.8.25 | 0.8.26 |
|---|---:|---:|
| Core Skill structures | 14 | 57 |
| Skill Tag ID combinations | 33 | 170 |
| Fully bound Skill Tag combinations | 105 | 935 |
| Body and defining Skill combinations | 114 | 1,211 |
| Body, defining Skill and Flaw combinations | 18,620 | 19,631 |

Core structures ignore range, Charges, cooldowns, numerical values, names and differences in Damage type. They preserve functions, triggers, timing restrictions, effects and support mechanics. The next row restores range, cadence and Damage Tag IDs. Bound combinations also restore parameters. Narrative Compel text and custom resource names are normalized. Flaws include Magnitude, typed weaknesses and growth, with references to the acting Skill normalized. The counts describe this sample. The two pools overlap, and other seeds can produce additional combinations. Several configurations can support the same tactical plan.

## Combat evidence

Each Basic Foe comparison uses the same draws, Enemy and initial combat seed. The policy looks for an appropriate target and timing, uses a free Reaction or an affordable autonomous Action, and otherwise follows the existing combat policy. The withheld case leaves the body on the field with its other purchases and suppresses only its defining Skill.

| Fights | Used Skill | Measured effect | 0.8.25 wins | 0.8.26 wins | Wins with Skill withheld |
|---|---:|---:|---:|---:|---:|
| 512 starting partnership fights | 454 | 386 | 287 | 298 | 236 |
| 512 controlled Reward fights | 409 | 337 | 401 | 419 | 380 |
| Combined | 863 | 723 | 688 | 717 | 616 |

All 34 Reward roles and all 25 named starter Skills registered an effect. The measure includes Damage, healing, movement, changed conditions and positive Support or Defend adjustments. A positive adjustment may leave the outcome unchanged. Redirection alone and later delayed effects can go uncounted. The narrowest triggers, including Rook’s counter when directly targeted, are Reward choices.

**The AP comparison.** Of the 1,024 fights above, 220 had an autonomous design. In a separate control we restored 25 body points, removed both AP Tags and kept the same Action. The owner paid for at most one attempt per turn while retaining at least one AP before other choices.

| Same 220 matchups | Wins | Independent defeated |
|---|---:|---:|
| Autonomous 1 and Self-Directed | 158 | 37 |
| Owner pays for the same Action | 123 | 33 |
| Autonomous body, defining Skill withheld | 138 | 33 |

In 52 matchups only the autonomous version beat the foe, and in 17 only the owner-funded version did. The autonomous partner acted in 206 fights and registered an effect in 171. Spending the owner’s AP on a second actor can displace a better action. A player can choose more selectively than the test policy.

**One AP or two.** An initial stress test placed an advanced companion with a fresh owner against Heroic Elites. Neither group won any of 128 fights. For the comparison below we raised purchases to 175 BP while preserving the owner’s starting Tags and Health/Stamina ratio. This isolates a power breakpoint without assuming how players would spend their Improvements. The first pass found that Field Dressing attempted a second use in only two of 14 matchups. Its generated body now retains one AP and the extra durability.

| Final 128 Heroic Elite matchups | Wins | Independent defeated | Fights with a measured effect | Signature uses |
|---|---:|---:|---:|---:|
| Autonomous 1 | 48 | 39 | 75 | 116 |
| Autonomous 2 | 54 | 58 | 80 | 190 |

The second AP costs another 50 BP, reducing base Threshold from 300 to 150. The two-AP version tried another use in the same grant window in 86 fights. Fourteen matchups went its way alone and eight went the other way. Keep two AP occasional. The small win difference leaves considerable uncertainty. Extra actions can change subsequent decisions and dice consumption. None of these scripted comparisons estimates a human win rate.

## Checks and scope

- Fixed negative pricing on short-range Hound and delayed Adder rolls. Verified the full catalogue against each distinct tier budget. Checked the owner’s actual reactable shot, range, named resources, purchase funding, Shared ownership and the cost of Self-Directed Actions.
- Checked 448 unchanged solo Builds, 64 partnered Builds through Training, Improvement, Upgrade and Fusion, 768 paired offers, 1,536 accepted Independents, 3,072 subsequent Skill grants and 32 Puppeteer inheritance cases. No missing opening or short recipient range occurred in the 0.8.26 sample.
- Checked Rattle’s limited Recovery in an actual dungeon with a controlled wound and roll. A Critical used one Charge, marked Field Dressing for Improvement, restored the owner and left both actors at zero AP. A fully recovered target was ineligible.
- Kept the existing save format and versioned the purchase generator as crawl-64-v12. Tested pending, accepted, alternate and declined Rewards, including replay of older purchases. No new art, Enemy recipes, drop rates or combat rules are part of this release.

## Verification

Type checking, 390 game tests, the production build, 84 browser tests and the playable Journey suite passed. Journey checks covered all 12 Enemy tiers, 576 dungeon completions and 6,912 refills. Chromium checks used desktop keyboard and emulated phone touch input, imported old and new saves, opened the Tag details and verified offline play. The 74 examples were regenerated from their seeds and checked at 390, 854 and 1,240 CSS pixels. Physical phone testing remains outside this review.

## Reproduce locally

Use Node 24 and installed dependencies. The offline gallery includes 33 starter pairings, all 34 Reward roles and seven higher-tier examples. The full comparison uses 3,072 Basic Foe runs, 220 owner-funded controls and 256 final higher-tier runs.

```sh
mkdir -p .artifacts/review41
node scripts/review41/census.mjs --previous > .artifacts/review41/previous.json
node scripts/review41/census.mjs > .artifacts/review41/census.json
node scripts/review41/gallery.mjs
node scripts/review40/audit.mjs --varied --summary > .artifacts/review41/audit.json
node scripts/review41/downtime.mjs
for mode in old new mute shared
do
  node scripts/review41/fights.mjs "$mode" > ".artifacts/review41/$mode.jsonl"
done
node scripts/review41/autonomy.mjs > .artifacts/review41/auto.jsonl
node scripts/review41/report.mjs
npm run check
npm test
npm run build
npm run test:browser
npm run test:playable
mkdir -p .artifacts/review40
node scripts/review40/ui.mjs
```

MUTTS rules and Tag data by Chad Bearsmith. Crawl adaptations under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
