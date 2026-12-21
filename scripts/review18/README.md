# Reproduce Build Review 18

This study is offline. It uses the released MUTTS Crawl engine at f00e4c030a5c452362c2e1e33ad8e9e765fb4a50 with an exported helper in scripts/review15-earn.mjs. Only the offline policy has a new Training priority. The synthetic test histories contain no player data.

## Read the evidence

Open MUTTS-Build-Review-18.html locally with JavaScript enabled, or use MUTTS-Build-Review-18.md. Run this from the extracted archive with Python 3.11 or later to validate the panels and regenerate the tables and interactive report.

```sh
python3 scripts/review18/results.py raw regenerated
```

- checkpoints.csv contains the 55 original checkpoints and 24 repeated checkpoints. In the arm column, take prioritizes Defend and universal prioritizes the shared Health and Stamina Training fee. Physical is the Defeat Threshold. Cutoff is the fifth investment. Guard and attack are printed Totals. Defense and offense add starting condition modifiers. Boss columns cover 64 original Heroic Boss matchups per character. ReliefSample covers the first 12 of those 64.
- encounters.csv includes 3,032 earned fights and 180 preliminary personal Flaw controls. The plan column names the opponent. Starter names the character plan. Match on seed, band, ceiling and draw, filtering to earned before comparing priorities. A zero in turn means the character never reached Your Turn.
- defense.csv covers all 960 original Heroic Boss matchups. The relieved results include the same 180 preliminary controls. The skip columns describe choosing Pass at each personal Defend Reaction the original policy would use. Identical branches reuse the same outcome. Free and paid count uses, early counts uses before a normal turn prompt. Acted counts at least one Your Turn choice other than End.
- progression.csv includes the initial state and one row per dungeon attempt. Shared is cumulative. The StaminaMarks field counts Improvement choices in that interval. Ordinary world fights can occur between attempts.
- raw contains synthetic frozen checkpoints, test histories, profiles, results and decisions needed to audit the calculations. The 20 baseline checkpoint sets come from Review 17. Their original export headers predate release. The study reads their frozen states directly. Do not import test saves into a personal Journey.

## Re-run the engine study

Use a separate checkout of the release with Node 24.22.3 and dependencies installed. Copy the archive's scripts directory over the checkout's scripts directory, preserving existing files. Run these commands from that checkout in a new output directory. Do not mix results from different revisions. Existing checkpoint and fight files can be reused by the scripts.

```sh
R=../new-review18
mkdir -p "$R/baseline" "$R/duels"
node scripts/review15-earn.mjs "$R/baseline" take
node scripts/review18/progress.mjs "$R/alt"
node scripts/review18/progress.mjs "$R/alt" 0 1 check
node scripts/review18/inspect.mjs "$R/baseline" "$R"
node scripts/review18/matched.mjs "$R/baseline" "$R/duels"
node scripts/review18/matched.mjs "$R/alt" "$R/duels" 0 1 universal
node scripts/review18/defend.mjs "$R/baseline" "$R"
python3 scripts/review18/results.py "$R" "$R/report"
node scripts/review18/check.mjs "$R/report/MUTTS-Build-Review-18.html"
```

The final check uses Playwright Chromium. Set CHROMIUM_PATH if using a system Chromium. All scripts use deterministic seeds. The generated HTML intentionally includes commentary for this frozen study. Review that text before reusing the template with any other dataset.
