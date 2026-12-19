# Asset Coverage Audit · Codex Plan

**Goal.** Check the approved files against a complete playable Journey before integration. Keep the headless build, saves, public files and Pages untouched.

- [x] Verify approval manifests and distinguish reusable files, references, superseded decisions and review-only dependencies.
- [x] Reconcile every character identity, pose, crop, NPC role, cast family, variant and evolution with the approved drawings.
- [x] Exercise both dungeon types, geography and stage assignments across seeds. Check site states against terrain and object sources.
- [x] Trace the visible Journey from launcher through every major decision and outcome, including Party, sound, offline and error paths.
- [x] Publish a checked matrix and prioritized findings with source references. Separate work for the playable rebuild from later production and design review.

See the [audit report](../../ASSET-COVERAGE.md).

## Reproduce

Run from the repository root with Node 24, the project dependencies and Python 3.12 with Pillow. The audit verifies the current files against the checked-in tables. It reads project sources, metadata, approved drawings and hashes. It never loads retired art, opens the game, writes to local storage or copies files into a build.

```sh
python docs/visual/coverage/audit.py
node --test --test-isolation=none tests/display.test.ts tests/world.test.ts tests/dungeon.test.ts tests/expeditions.test.ts tests/journey.test.ts tests/encounters.test.ts tests/downtime.test.ts tests/formation.test.ts
```

Use `--reviews /workspace/shared/downloads` to check the actual external review files as well. The [input table](review-inputs.csv) lists the seven folder names. Without that option only their manifests, repository matches and paths are compared. Use `--write` only when intentionally refreshing the derived tables. The source for the [coverage rows](coverage.csv) is [states.psv](states.psv). The script fails if an action, panel or place is missing, repeated or no longer defined. Snapshot changes require interpretation. New scores and illustrations still require designer review.

To export a filterable copy, install openpyxl and run `python docs/visual/coverage/workbook.py /tmp/MUTTS-Crawl-Asset-Coverage.xlsx`. The workbook includes the review summary for this revision. Update its prose if changing the sample or scoring a later build.

## Scope and limitations

The seed probe calls the headless generator, legal starting builds and encounter creation. It enters each dungeon directly from a test Journey in the world state, with zero prior visits, to isolate the two locations. It does not play through all floors. The room and interaction test uses the current terrain graph. The second check executes only the pinned gallery helper, identical in the three approved navigation examples. The camera test compares the native stage at each room centre with the three approved fixture bounds. All three checks are diagnostic. Their purpose is to expose differences between the review and the implementation.

The review captures become visual acceptance criteria for integration. Compare rendered states at 1× and integer multiples, with visible inputs and generated content on desktop and landscape phones. Keep any new design studies separate for approval.
