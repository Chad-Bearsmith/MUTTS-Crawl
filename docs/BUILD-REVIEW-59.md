# Build Review 59 · Enemy defensive progression and combat pacing

**Approved for 0.8.36 after [Review 60](BUILD-REVIEW-60.md).** New Journeys use the full defensive progression recipe, `crawl-64-v16`. Existing Journeys keep their recorded generator. The comparison below calls 0.8.35 (c1a95b4) “live” and the approved changes the “candidate”. The SRD 42 ×5 Defeat Threshold, encounter budgets, difficulty thresholds, player progression, Flee and rewards stay unchanged.

## Decision

Letting some Enemies defend again gave high-BP Guardians more time to act. Players who rely on ending combat quickly may find them harder. The expanded earned Build study found that the Heroic Boss difficulty spike was already present in 0.8.35. Players choose how much to invest in defenses and can Flee prolonged encounters.

## What changes

- At 100 and 125 BP, keep generation unchanged, including existing [Innate] Skills. From 150 BP onward, selected Enemies can develop an existing [1 Free] defense into [Innate]. The purchase trades the free use and cooldown for a recalculated Skill Total. Armored creatures tend to develop this earlier. Sudden-strike creatures remain more exposed. Existing charge limits and required Boon payments still matter.
- From 200 BP, an eligible creature with a Wounded restriction can spend its last growth purchase on a second guard. The two windows never cover the same hit. Thresholds can leave a gap. A creature can prepare a counter while fresh, escape or manage Banes later. Kiln’s Bank the Coals can grant [Reduce Bane] when its early guard already removes a Bane.
- Some evasive creatures learn to Defend while moving. Others develop an existing Passive with [Hidden], [Boost Health] or [Fortune Defend]. Changes to a Passive can lower the Magnitude of its original effects. Spending the final growth purchase can replace another benefit.
- Selected armored, stationary [Innate] guards gain [If Initial Success] and [Automatic]. Movement stays voluntary by design. SRD 42 allows [Automatic] movement. This study excludes guards with a wound gate, cooldown, charges or Boon expenditure from involuntary use. An earlier version allowed a newly crossed wound threshold to trigger a guard after the hit.
- The same construction seed produces the same choice regardless of the player's Build. Preserve Attack purchases, signature, universal Health and Stamina purchases, and Flaws. Retain specialist encounters and the live AI. No extra Skill slots or free BP.

## Generation

The audit used four fixed rolls for each of 64 archetypes across all 12 Enemy packages. Each row below shows counts per 256 rolls. Adjacent Boss and Foe packages with equal BP have identical counts. These are balanced samples, so they do not estimate how often a creature appears in a Journey.

| BP | Any Defend | Innate Defend | Automatic Defend | Two guards | Ready twice at 0 AP |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 97 → 97 | 8 → 8 | 0 → 0 | 0 → 0 | 7 → 7 |
| 125 | 112 → 112 | 30 → 30 | 0 → 0 | 0 → 0 | 23 → 23 |
| 150 | 123 → 126 | 49 → 71 | 0 → 1 | 0 → 0 | 39 → 58 |
| 175 | 136 → 144 | 70 → 98 | 0 → 6 | 0 → 0 | 54 → 78 |
| 200 | 147 → 156 | 77 → 114 | 0 → 9 | 0 → 10 | 59 → 97 |
| 225 | 159 → 168 | 77 → 126 | 0 → 10 | 0 → 16 | 59 → 108 |
| 250 | 180 → 190 | 77 → 147 | 0 → 18 | 0 → 25 | 59 → 134 |
| 275 | 193 → 203 | 77 → 158 | 0 → 18 | 0 → 26 | 59 → 140 |
| 300 | 200 → 210 | 77 → 170 | 0 → 18 | 0 → 27 | 59 → 149 |

“Ready twice” checks legal declarations at full Health against two separate targeted Fire Attacks with 40 initial Degrees in Round 1. It pays the first cost and holds damage, healing and position fixed. It measures availability. Neither success nor damage prevention is guaranteed.

Across 3,072 packages, 784 changed, covering 60 archetypes. All passed funding, distinct choice, damage plan and support checks. The design inspector shows every changed purchase. The generation data also counts recovery, concealment, Health boosts and Defend support separately.

## Matched combat

Each comparison keeps the same player purchases, starting conditions, encounter and decision policy. Different actions can change later rolls. Count combat rounds from Round 1 after Deployment. P90 is the round by which 90% finished. Wins are player victories.

| Sample | Pairs | Mean rounds | Median | P90 | Round 1 wins | Wins |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Final Guardian | 832 | 2.559 → 3.017 | 2 → 2 | 4 → 5 | 401 → 286 | 798 → 786 |
| Overworld | 208 | 2.365 → 2.620 | 2 → 2 | 4 → 4 | 80 → 64 | 205 → 205 |
| Solo Boss lineup | 192 | 3.339 → 4.010 | 1 → 2 | 5 → 6 | 96 → 63 | 186 → 181 |
| Coin Diver checkpoints | 128 | 2.984 → 3.164 | 2 → 2 | 7 → 7 | 45 → 34 | 80 → 68 |
| Bell Jumper and Reed Piper | 64 | 2.047 → 2.047 | 2 → 2 | 3 → 3 | 0 → 0 | 5 → 3 |

The **441 Guardian fights at 200+ BP** with two ready, zero-AP player defenses are a subset of the first row. This is the same subset as Review 58. Round 1 wins went from 291 to 181. Victories before the Guardian’s first regular turn went from 211 to 131. Reactions could still occur. Mean length rose from 2.356 to 3.168 rounds, median from one to two, P90 from three to five. Wins went from 428 to 417. Seven fights in each version lasted more than 20 rounds.

The 1,424 pairs include 403 changed Enemy lineups. Identical builds reuse identical results. All 1,040 baseline Guardian and overworld records matched Review 58, including seeds, outcomes, rounds, commands and player decisions. Overworld includes 16 encounters at each of 13 thresholds, with 31 groups overall. It is a sample of the larger Review 58 pool. The lineup separately pairs all 64 player and Enemy archetypes once per budget at 200, 250 and 300 BP in neutral solo fights.

### Which changes matter?

Each step includes the previous changes. The lineup and checkpoint columns reuse the same 192 fights in each respective sample. Each player follows a fixed strategy and never flees.

| Step | Lineup Round 1 wins | Lineup wins | Checkpoint wins | Checkpoint Round 1 losses | Checkpoint losses before first turn |
| --- | ---: | ---: | ---: | ---: | ---: |
| Live | 96 | 186 | 85 | 33 | 12 |
| Innate progression | 68 | 181 | 75 | 38 | 12 |
| Add complementary guards | 66 | 182 | 75 | 38 | 12 |
| Add evasion, support and trigger conditions | 63 | 181 | 72 | 39 | 12 |
| Add selective Automatic and its Tag credit | 63 | 181 | 71 | 39 | 12 |

The AI already used available ordinary guards consistently. In the final lineup 3,637 of 4,090 positive-initial-Degrees player Attacks directed at the Enemy received a guard. A self-targeted use check at resolution found no skipped legal ordinary guard on the other 453, and no guard after resolution. The live lineup had one suppression during a recursive chain. This check does not judge optimal movement, targeting, other Reactions or the value of conserving resources.

### Earned Builds and limitations

The scaled tests give the player an [Innate] Tideglass Buckler from real Market stock. Above 100 BP they reprice an existing personal Defend when present, adding [Innate] and making stationary guards [Automatic]. They intentionally favor player defense. Repeated seeds across BP levels are related observations.

Six separate checkpoints retain actual purchases from earlier simulated Journeys. Each starts at full Health under SRD 42 against its own 32 generated final Guardians. The checkpoints carry 13–15 Flaws each. The four Coin Diver checkpoints differ in training, Skills and equipment. Health training held at 15 wins, split training went from 17 to 15, and the two Stamina paths went from 25 to 21 and 23 to 17. Bell Jumper went from two to one and Reed Piper from three to two. These are six histories across just three starting archetypes. They cannot establish typical player difficulty or isolate a causal effect of the training choice.

## Outlier checks

- **Gate Ox against Reed Piper**, encounter seed 795588663, construction seed 2447760794, job 4169. Live took four rounds. An unlimited cleanse with [Boost Defend], [Fortune Defend] and an [On Defend] payoff took 111. [2 Free] took 12. [Innate] with [6 Charges] took five. All four were player wins. The limit applies to this combination when developing a new [Innate] guard. Existing purchases stay intact.
- **Rain Snail against Canyon Guide**, seed 3801745367, lineup job 174. All versions used the same Enemy. An extended replay resolved in defeat after 151 rounds and 20,544 steps. Changing the starting zone from IV to III also took 151 rounds. The existing long tail remains.
- **Bone Collector against Beacon Keeper**, lineup job 98, rose from a one-round win to a 21-round loss. **Moss Elk against Lock Warden**, job 140, fell from a 25-round loss to a 15-round win. Four lineup encounters exceeded 20 rounds in each version. The aggregate hides individual swings.

## Verification and reproduction

TypeScript and production build passed. The shared suite passed 450 tests before the last charge adjustment. All 16 focused Review 55, 58 and 59 tests passed on the final candidate, including the new charge regression. Chromium passed all 98 application cases with extended test timeouts. The offline inspector passed at 1180×820, 844×390 and 390×844. Phone results are emulated. Those checks were performed before integration. The production game selects the full recipe for new Journeys.

From the project root, use the project Node version and Python 3. Install the normal project dependencies first. All generated reports go under `.artifacts/review59`. The compact fixture holds only the six test Builds.

```sh
node scripts/review59/audit.mjs 4
for sample in main earned additional; do
  node scripts/review59/runs.mjs live "$sample"
  node scripts/review59/runs.mjs full "$sample"
done
for sample in earned additional; do
  for arm in innate paired manual; do
    node scripts/review59/runs.mjs "$arm" "$sample"
  done
done
node scripts/review59/lineup.mjs
REPLAY=174 node scripts/review59/lineup.mjs
node scripts/review59/gate.mjs
python3 scripts/review59/report.py
CHROMIUM_PATH=/usr/bin/chromium node scripts/review59/verify.mjs
```

Source · Chad Bearsmith, [MUTTS SRD 42](https://github.com/Chad-Bearsmith/MUTTS-Companion/blob/ecfc87e05f64f44f6dfcc27342eaddc13c8e6b0e/packages/data/releases/srd.json), used under CC BY-NC-SA 4.0. The growth choices and sampling rules are specific to Crawl.
