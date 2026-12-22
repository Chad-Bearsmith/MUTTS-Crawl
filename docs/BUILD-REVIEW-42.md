# Build Review 42 · Independent Skills and Flaws

**Approved for 0.8.27.** A new Journey uses crawl-64-v13. Existing saves keep the generator that created their purchases, Reward alternatives and combat decisions.

## Approved design

Keep the eight starting partnerships and expand what each can do. Add the 14 Reward roles below. Preserve the chance of drawing an Independent, one in eight starting drafts and one in 200 ordinary victory rolls. The decision to take one still belongs to the player.

**Start with Rattle.** In seed 3098215656, Build 1, a wounded Bone Piper can Defend. Rattle can answer that Defend with Stitch the Gap, a free attempt to heal and clear a Bane. A failure increases Rattle’s vulnerability to Slashing by 4, starting at Magnitude 5. Once Rattle reaches 20% Wounded, Recurring Slashing becomes more effective against it. Each Flaw costs 50 FP. The two weaknesses give the player a reason to protect Rattle without making the next rescue less likely to succeed.

**Then try Wisp.** In seed 1457684129, Build 3, the Sun Shepherd can place Wisp separately. Pin to the Bank answers an initially successful Radiant shot within two Zones of Wisp. A forward position covers distant enemies. Wisp cannot follow a retreat. An existing 0.8.26 Journey with this seed still has Crack the Shell.

## New choices

| Roles | Decision in play |
|---|---|
| Spool and Dynamo | Recover a named resource after a failed matching shot or bank it after a successful Defend. Require an actual source and spender in the Build. Tested with the Wheelwright spending Momentum through Spare Axle. |
| Bugler and Stitcher | Turn a successful Defend into an offensive opportunity, or heal a wounded defender as they guard. |
| Cradle and Shuttle | Follow a successful Recover with protection, or a Boon with movement, removal and Stamina support. Require the owner to have a corresponding usable trigger. |
| Sieve and Lockpick | Answer an applied Bane or use a free Oppose against an initially successful Defend. Lockpick needs a defendable shot. |
| Ballista and Palisade | Commit a fixed position at deployment. Cover a matching shot from up to two Zones away, or protect and move allies within one Zone. |
| Effigy and Firebird | Interpose to receive a hit. Effigy starts at 125 BP and repairs at scene end. Firebird starts at 175 BP and can also restore itself on redeployment. Summon creates no Reaction event. |
| Drover and Veil | Use independent AP to reposition and expose an enemy, or apply Hidden to one or two recipients. |

The two construction thresholds leave at least 25 body Total. The 125 and 175 BP minimums apply to new Reward bodies in this generator. The SRD Tag Library and player upgrade choices are unchanged.

## What changed in Flaw generation?

The signature supplies material, name and damage affinities. A roll favors flavor, tactical timing or a more pronounced vulnerability. These are generation weights. The player sees only the actual conditions. Lighter rolls favor more, smaller exposures when funding permits. Tactical rolls favor events. Pronounced rolls favor broader or always-active penalties.

- Direct Damage, recurring Damage and Blind can be amplified separately. Environmental exposure can amplify a Zone’s Bane or reduce its Boon. Those weaknesses can go unused in ordinary terrain.
- An owner who can actually treat the body can expose vulnerabilities to poor Recovery or Bane removal. A rolled Boon or Shared passive can create a dispelling weakness. A Shared passive alone never qualifies a partner for reduced incoming rolled Boons.
- Thresholds turn weaknesses on or off. At most one Flaw can grow. Growth begins at Magnitude 5 and follows a matching receipt, use, success or failure. The specific-Skill forms bind the actual purchased name. Temporary growth resets at scene end.
- The generator chooses one to three Flaws at 100 BP and up to four at larger budgets. The body and its internal Skill are separately funded. Every internal Skill receives its exact BP in the Independent’s own FP. The owner receives none. Rolls avoid inherited penalties, Fatigue, Initiative loss and penalties on the defining Skill’s roll.

### Comparing equal samples

Each row uses 64 player archetypes, four Builds each, two Reward choices and the same tickets in each version. A pattern consists of the Bane and modifier Tag IDs on each Flaw. It ignores names, Magnitudes, parameters, FP allocations and ordering. These are observed counts in 512 cards per row.

| BP | 0.8.26 patterns | Review 42 patterns |
|---:|---:|---:|
| 100 | 31 | 236 |
| 125 | 54 | 334 |
| 150 | 74 | 311 |
| 175 | 70 | 261 |
| 200 | 63 | 444 |
| 225 | 66 | 405 |
| 250 | 56 | 433 |
| 275 | 35 | 376 |
| 300 | 9 | 321 |

At 300 BP, distinct FP allocations rose from 4 to 100. Across the nine limits the share of individual Flaws with Magnitude 5–7 rose from 30.8% to 43.6%. Magnitude 13–19 fell from 41.4% to 28.9%. A narrow exposure can matter less than a smaller penalty that is active throughout a fight.

### Independent variety

A separate sample repeats Review 41’s 12,000 starting Independents and 12,000 Reward cards. All 12 Enemy packages have equal weight in the Reward sample. Different names, appearance and BP alone do not count as extra roles.

| Measure | 0.8.26 | Review 42 |
|---|---:|---:|
| Starting partnerships | 8 | 8 |
| Starting partnership and defining Skill pairings | 33 | 49 |
| Named starting Skills | 25 | 33 |
| Reward roles | 34 | 48 |
| Core Skill structures | 57 | 75 |
| Body and defining Skill combinations | 1,211 | 1,257 |
| Body, defining Skill and Flaw combinations | 19,631 | 21,325 |

Core structures ignore range, Charges, cooldowns, numbers and damage substitutions. The final two counts include actual Tags and bindings, with Flaw Magnitudes in the last row. These are sample counts. A different Tag combination can still lead to a familiar decision.

[Autonomous N] [Self-Directed] appeared on 17.6% of starting Independents and 21.0% of Reward cards, down from 21.3% and 22.7%. More of the new roles are Reactions. At least one self-directed choice appeared in 2,317 of 6,000 Independent offers.

## Combat review

The same 1,024 Basic Foe matchups were played with the previous generator, 0.8.27, and 0.8.27 with its defining Skill withheld. The last control retains the body and Shared Skills. The 512 Reward trials deliberately add a Basic Foe Independent to the Build. They do not represent the ordinary drop rate.

| Fights | 0.8.27 used | Measured change | 0.8.26 wins | 0.8.27 wins | Withheld wins |
|---|---:|---:|---:|---:|---:|
| 512 starting partnerships | 446 | 401 | 298 | 290 | 233 |
| 512 with a Reward | 408 | 347 | 419 | 410 | 374 |
| Combined | 854 | 748 | 717 | 700 | 607 |

The new generator won 17 fewer fights than the previous generator and 93 more than the withheld control. Measured changes rose from 723 to 748. These include damage, healing, movement, conditions and positive roll adjustments. A modifier may leave the result unchanged. Redirecting a hit and scheduling a later effect can escape this count. The policy and dice sequence matter. These trials establish usable decisions against Basic Foes and leave higher-tier difficulty open.

**Veil iteration.** The original one-target design drew attacks onto Veil. It fell in 22 of 30 fights. The revision permits up to two targets. On the same 30 matchups with the final purchases, covering both led to 18 wins and 5 partner defeats. Covering only the owner led to 21 wins and 20 partner defeats. Switching to both after the partner took damage led to 19 wins and 11 partner defeats. Withholding the Skill produced 19 wins and 5 partner defeats. Keep the targeting decision available. This small sample gives no basis for automatically using the Skill every turn.

**Reachability.** Every one of the 114 gallery purchases produced an effect in 177 total combat probes. Two examples redirected a hit and one scheduled a delayed effect. The test changed opponents until it saw an effect, so these probes are excluded from the win table. The 300 BP examples test mechanics, not difficulty.

## Checks and reproduction

Type checking, all 398 game tests, the production build, all 84 browser tests and the playable Journey suite passed. The target adjustment audit exercised all ten varieties of vulnerability across the gallery and a separate Hitch example, including both sides of conditional thresholds. Keyboard and touch checks used Chromium with an emulated phone layout.

The progression audit covered 448 unchanged solo starters, 64 starting partners through Training, Improvement, Upgrade and Fusion, 768 paired Independent offers, 3,072 follow-up gifts and 32 specialist Enemy checks. Fixed-seed tests cover new and prior Journey generators, pending Rewards, either acceptance, decline and save replay. Production UI checks imported v10–v13 Journeys, opened Party and inspected actual Tags with keyboard and touch.

Run from the project root with Node 24. The gallery is a standalone file and never enters the game bundle.

```sh
mkdir -p .artifacts/review42
node scripts/review42/census.mjs
node scripts/review40/audit.mjs --adaptive --summary
node scripts/review41/census.mjs --adaptive > .artifacts/review42/full.json
node scripts/review41/gallery.mjs --adaptive
node scripts/review42/examples.mjs
node scripts/review42/effects.mjs
node scripts/review42/cover.mjs
node scripts/review41/fights.mjs new
node scripts/review41/fights.mjs adaptive
node scripts/review41/fights.mjs adaptive-mute
npm run check
npm test
npm run build
npm run test:browser
npm run test:playable
node scripts/review40/ui.mjs
```

Rules reference — MUTTS SRD, Independent Skills, Trigger Events, Flaw Rules, Banes and Boons, and Skill Advancement. MUTTS rules and Tag data by Chad Bearsmith. Crawl adaptations under CC BY-NC-SA 4.0. See SOURCES.md for the pinned reference and credits.
