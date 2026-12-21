# Build Review 19 · Reproducing the tests

All fixtures are synthetic. Nothing here should be imported into a personal Journey. The study uses the unmodified released combat engine at f00e4c030a5c452362c2e1e33ad8e9e765fb4a50. It has no production entry point.

## From the evidence archive

Read MUTTS-Build-Review-19.md or open MUTTS-Build-Review-19.html in a browser. The HTML has no network dependencies. Use Python 3.11 or later to check the pairing, counts, build metadata, coverage and outcomes and regenerate all tables and the interactive review.

```sh
python3 scripts/review19/results.py raw regenerated
```

The report commentary is specific to this study. Change it if rerunning with different rules or different inputs.

- **thresholds.csv** lists the proposed eligibility thresholds. Group entries above 200 BP extrapolate the Heroic pattern and await testing.
- **encounters.csv** has one row per trial, including the equivalent Basic Boss and Heroic Foe check. For primary statistics exclude form h. For player progression compare the same arm, seed and index. For paired strategies compare the same index at the same checkpoint and formation. Draw is the encounter seed. Index is a position in a fixed deck. The additional Journeys use block 20 and different draws.
- **crossings.csv** lists the first earned threshold crossings. Seed plus arm identifies a history. Take prioritizes Defend. Universal prioritizes shared Health and Stamina Training. Power can exceed the checkpoint when one completion grants several Improvements.
- **summary.csv** contains counts by sample, checkpoint, formation and Training priority. Both is the sum of the two strategies. Mean, median, p90 and longest are normal rounds, beginning with game round three. Hurt is mean final Damage Value as a percentage of personal Defeat Threshold among victories.
- **contrasts.csv** shows changes from the first condition to the second. Gain and loss are paired victory changes. GainAction and lossAction record changes in whether a normal action occurred.
- **Raw files** contain the matched draw schedules and compact outcomes. The 20 original and eight repeated command histories and Review 18 snapshots are under inputs. Review 17's original synthetic histories have historical offline headers. earn.mjs plays back their recorded commands through the current Journey entry and compares actual party state with the frozen checkpoints.
- **Form keys** use f for Basic Foe, e for Basic Elite, b for Basic Boss, h for Heroic Foe, j for Heroic Elite and k for Heroic Boss. Repeating a letter gives group size. In initiative order, p is the player and numbers are Enemy slots. Turn and action are game round numbers or zero when absent. Early counts Enemy Attack uses before a non-End choice at Your Turn, including Reactions. Damage is measured at combat end. A survived consequence counts as a lost combat.
- **Stages** are pilot for initial tests, reverse for inverted group order, check for other Basic matchups, middle for 145, later and laterCheck for 185, growth for 175 with the original Basic groups, upper for Heroic pairs, crowd for larger Heroic groups and heroes for the additional Heroic tests.

## Re-run the engine

Use Node 24.22.3 with dependencies installed in a separate checkout of the release. Copy the archive's scripts/review19 into that checkout. Run from the project root and point INPUT at the extracted inputs folder. Use a fresh output directory for every revision. The scripts skip completed files when resuming a run.

```sh
INPUT=../inputs
R=../new-review19
node scripts/review19/earn.mjs "$R" "$INPUT/baseline" "$INPUT/repeat"
node scripts/review19/audit.mjs "$R" setup
for stage in pilot reverse growth middle later upper crowd
do
  node scripts/review19/play.mjs "$R" "$stage" 0
done
node scripts/review19/play.mjs "$R" check 20
node scripts/review19/play.mjs "$R" laterCheck 20
node scripts/review19/heroic.mjs "$R"
node scripts/review19/audit.mjs "$R" check
node scripts/review19/audit.mjs "$R" crowd
node scripts/review19/audit.mjs "$R" later
python3 scripts/review19/results.py "$R" "$R/report"
node scripts/review19/check.mjs "$R/report"
```

The optional final two arguments for earn.mjs, play.mjs and heroic.mjs are zero-based offset and stride, useful for splitting the same work among workers. The browser test requires Playwright Chromium or CHROMIUM_PATH pointing at a local Chromium. The replay checks compare the entire final combat state. No production changes, service or network access are needed to read the report.
