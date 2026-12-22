# Build Review 37 · Reproduction guide

These studies run against [MUTTS Crawl 0.8.23](https://github.com/Chad-Bearsmith/MUTTS-Crawl/tree/588ca6d0fa99519e9be65672e2986e75abbf9c2c). Extract the bundle into a clean checkout of that revision with the project dependencies installed. It includes the Review 36 sampling helper and the measured results under `.artifacts/review37/`. Read [the report](../../docs/BUILD-REVIEW-37.md) for the guide, attribution and interpretation.

Use Node 24.22, Bash and Pandoc. The full replay re-creates the output files, takes several minutes and uses up to three Node workers at once. Run from the checkout root.

```bash
bash scripts/review37/run.sh
```

For a quick verification with the bundled results, run the following from the checkout root.

```bash
node scripts/review37/aggregate.mjs
node scripts/review37/personal-check.mjs
pandoc -f gfm -t html5 --wrap=none docs/BUILD-REVIEW-37.md | node scripts/review37/report.mjs
```

The report is a standalone HTML file in the study output directory. Filtering and navigation work offline. Print it to PDF for the condensed version.

## Study definitions

- The recommended selection uses Enemy revision 5 and personal revision 6. Earlier versions are preserved to reproduce comparisons. No app module imports the study.
- Enemy revision 1 tried direct links to abilities. Revision 2 removed early Hinder and screened nominal Totals. Revision 3 added a split Kiln weakness. Revision 4 reduced growth after longer stress tests. Revision 5 adopts the designer’s flavor-first standard and limits growth to a finite source. The numerical limits in this experiment are design choices.
- `integrity5.json` covers 256 extra seeds per role. `all` counts eligible alternatives over all seeds, including repeated designs. `sets` counts tag and magnitude lists within each role. The selected group is indexed by the last Flaw's name. Synthetic stress probes use success events up to 10 times or the actual Charge limit. They are separate from combat.
- Folds 0 and 1 rotate the same 64 Enemy seeds per role against different opponents and different character variants. Fold 2 uses 64 further Enemy seeds per role. Each fold runs the same 64 player archetypes against each role with both policies. Rows using identical finalized purchases and identical controls can reuse earlier runs. Comparisons are not counts of independent human matches.
- In the paired JSONL results, `ps` and zero-based `index` give the draft. `es` and `seed` identify the Enemy Build and fight. Each `brief` triple gives player victory (0 or 1), rounds and whether the player went first. The `bare` control removes every Enemy Flaw. The `shadow` control removes every Flaw except Initiative. Both deliberately keep funded Skills. Neither is a legal proposal.
- `impact` counts detected non-Initiative roll or effect modifier changes during a fight. `peak` is the largest observed active non-Initiative Magnitude. `triggered` only measures activation or growth. `different` compares the pilot to the shadow control by first actor, winner, round count and ordered Skill uses. `vsBare` applies that summary to the no-Flaws comparison. An unchanged summary can still include different Damage or rolls.
- `final.json` contains the headline comparisons. For the 805 losses, `return-*.jsonl` records retry wins in the order no new Flaw, released offer and same-type scar proposal. `new-*.jsonl` adds the revised retry and two results against a different Basic Foe. That foe is sampled from all other standard archetypes using the released generator. Only the player's added Consequence changes within that pair. Identical Flaw bindings reuse the corresponding result. The policy simulation keeps direct lethal hits, Bane successes, failed guards and first actor as evidence. It does not infer a cause for unresolved or indirect harm.
- `personal.json` includes the controlled duplicate, immunity, treatment and threshold checks. The 5 → 10 scar test is a retired growth proposal. Current personal proposals have no growth. Named setbacks require a witnessed secondary Skill. Scenarios with combat logs can use that evidence in addition to the automated subset.
- `journeys.json` covers four native routes with actual defeats. Pilot commands replay on top of published checkpoint data. The study does not install a save migration. Test money for a final cure and one relief Reward were supplied only to the isolated treatment checks.
- `rules.log` is the focused regression run. Timing varies by machine. The Guide and this study adapt the MUTTS rules and data by Chad Bearsmith under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
