# Build Review 12 · Heroic Bosses and mandatory fights

**Offline study of 0.8.7 at c0ab342.** The released rules, approved thresholds, exports and group policy remain unchanged. The two experimental Enemy purchases appear only in the review scripts.

## Decision

Keep the three-guardian option and the 175 and 200 thresholds. Test the opening exchange before making Bosses rarer or changing their budgets. The side that won Initiative usually won the fight. The longer routes let more characters reach the final guardian.

The [Review 11](BUILD-REVIEW-11.md) routine chooses the first shared Universal mark, which is Health. It won 85 of 660 Heroic Boss fights across two sets of 30 encounters and eleven developed characters. The winner of Initiative won **624 of 660**. The player reached a normal turn in only 122 fights. Reactions, deployment and Critical choices can occur earlier. Both sides declared an Attack, including Reactions, in 98 fights.

## First crossing and matched encounters

Twenty selected Journeys covered all 19 starting plans, with two Gale Sailors. Twelve seeds came from the earlier extended sample, including several strong performers. Eight filled gaps in plan coverage. After 1,198 Dungeon visits, 19 had reached 175 and 11 had reached 200. Beacon Keeper stayed below 175. The same Journey can appear in both bands. These are repeat observations of selected characters under one tactical policy. They do not estimate human success rates.

For each first crossing, replay the export from character creation. Compare from town after full Rest. Reuse the encounter seed and initial random streams for both tiers. Opponent choices, later dice consumption and specialist availability can differ. List A has three seeds per standard Enemy plan.

| Band | Opponent | Player wins | Player first | Reached a normal turn |
|---|---|---:|---:|---:|
| 175 | Basic Boss | 366/570 | 351/570 | 446/570 |
| 175 | Heroic Elite | 172/570 | 267/570 | 305/570 |
| 200 | Heroic Elite | 175/330 | 186/330 | 215/330 |
| 200 | Heroic Boss | 38/330 | 37/330 | 49/330 |

On copies with all personal Flaws removed, the ceiling results rose to 206/570 and 44/330. This checks the immediate effect only. It leaves Independent Flaws, missed opportunities, past losses and the rest of the character intact. List B, a separate draw of three seeds per plan, produced 47/330 Heroic Boss wins with the original Health strategy.

## Does improving Stamina fix it?

Re-earn all eleven 200 starts from creation, choosing Stamina whenever the owner receives a shared Universal Improvement. Keep the other choices under the same policy. All eleven reached 200 again. Their purchased Stamina totals were 83–124 versus 42–54 in the Health sample. The resulting Defeat Thresholds were 174–255 versus 330–429. This comparison includes the resulting differences in victories, equipment, Training, Flaws and growth.

| Strategy on list A | Player wins | Player won Initiative | Boss won Initiative |
|---|---:|---:|---:|
| Health | 38/330 | 30 wins in 37 | 8 wins in 293 |
| Stamina | 168/330 | 168 wins in 175 | 0 wins in 155 |

The apparent 50.9% success rate hides 155 losses before a normal turn. [Combat](../src/rules/combat.ts) starts the owner at zero AP. [Stamina](../src/rules/rounds.ts) contributes to both Initiative and a turn's AP grant. A stronger opening can therefore give one side time for several Attacks before the other side receives AP.

Of 60 Bosses, 23 had a free Defend restricted to under half Wounded, 16 had one with Cooldown 2, 15 required over half Wounded and six lacked a free Defend. On list A, Stamina-first characters won 121 of 124 fights where they moved first against the first two groups. This is a purchase audit. It does not say that a Defend was used or succeeded on any particular Attack.

## Two offline changes to Press the Breach

This 200 BP Passive adds Boost Stamina on 30 of the 60 Bosses and Fortune Stamina on the rest. It also supplies Boost Initiative on 39. The other 21 already use Reduce Remove Boon. Compare both lists with the same eleven Health-developed characters. Each alternative recompiles the purchase and runs the existing package checks.

| Purchase | Wins | Player first | Reached a normal turn | Initiative winner won |
|---|---:|---:|---:|---:|
| Released | 85/660 | 81/660 | 122/660 | 624/660 |
| Replace Boost Initiative with Reduce Remove Boon | 99/660 | 109/660 | 148/660 | 614/660 |
| Also require over 50% Wounded | 200/660 | 253/660 | 290/660 | 581/660 |

Initiative is already rolled before taking Damage, so a delayed Boost Initiative would be wasted. The wound condition also changes the Passive's Magnitude. The later version improved the Health sample but pushed the Stamina sample to 264/330 on list A. Neither version reliably gives the slower side a response. Do not ship these experiments.

## Mandatory routes

Each checkpoint tried four branches per length at each of the Flooded Belfry and Sunken Kiln entrances. On each branch, collect the key and drain the floor, skip optional fights, decline bonus Rewards, and use up to one Downtime Scene per stair victory when needed. Require an actual return to Training for a clear. The next branch starts by taking the ordinary entrance exit from the pre-combat save. It keeps no growth or consequences from the trial. The sample deliberately balances lengths and locations.

For every branch, also fight the same final guardian from the rested starting party, including when a stair prevented reaching that fight. The two lengths use different generated Dungeons. Only each route and its direct fight are paired.

| Band | Required | Lost on stairs | Reached final | Won final directly from Rest | Cleared |
|---|---:|---:|---:|---:|---:|
| 175 | 2 | 65 | 87/152 | 62/152 | 38/152 |
| 175 | 3 | 10 | 142/152 | 56/152 | 53/152 |
| 200 | 2 | 59 | 29/88 | 19/88 | 10/88 |
| 200 | 3 | 23 | 65/88 | 21/88 | 14/88 |

All 323 reached final fights agreed with their fresh results. The player carried Damage into 17 of those fights. Across 480 routes, stairs eliminated 43 otherwise successful branches. At 200, 130 routes drew Heroic Bosses and only 11 of those cleared. The single stair at 175 on two-fight routes stopped more parties than the two lighter stairs at 125 and 150.

## Next controlled tests

1. Preserve the R01 budgets and ordinary AP rules. Trace the first incoming Attack, legal Defends, free uses, repeated Attacks and opportunity for a useful response on both sides. Test defensive and mixed Universal progression with the same seeds. Keep a meaningful promotion spike.
2. Separately vary the two-fight stair between 25 and 50 BP below the ceiling while holding each final guardian fixed. Leave the three-fight budgets alone during that check.
3. Check with human play before changing the release. This review does not settle mixed strategies, higher ceilings, group combat, or eight-region pacing.

## Reproduce

Use Node 24 and a fresh working directory for data. The last four simulation scripts resume completed checkpoints by filename. The offline harness uses [the existing decisions](../scripts/reviewPolicy.mjs) and [Journey driver](../scripts/review11-play.mjs). The summary validates seed coverage, pairing, budgets, route sizes and counts. No browser or live-service connection is required.

```sh
out=$(mktemp -d)
node scripts/review12-earn.mjs "$out/earned"
node scripts/review12.mjs "$out/earned" "$out/duels"
node scripts/review12-routes.mjs "$out/earned" "$out/routes"
node scripts/review12-opening.mjs "$out/earned" "$out/open"
node scripts/review12-stamina.mjs "$out/earned" "$out/stamina"
node scripts/review12-summary.mjs "$out"
```

The scripts save ordinary compressed Journey exports and trial results outside the playable bundle. The route script also captures example positions before guardians. The verified review exports use seed 9 at Sunken Kiln visit 68 on floors one and three, and seed 20 at Flooded Belfry visit 56 on floor three. Only the display names differ from the simulation.
