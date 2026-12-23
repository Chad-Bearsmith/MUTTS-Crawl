# MUTTS Crawl development plan

## Codex Plan · Build Review 60 — Earned Build viability and defensive readiness

Goal — Measure how actual Journey purchases perform against matched Guardians and report combat length at every BP benchmark. Keep the Review 59 candidate separate from playtest 0.8.35.

- [x] Collect current Journey checkpoints across the starting roster and verify the earlier six-Build comparison.
- [x] Compare matched Guardians and test player defense, offensive support, Flaws and tactical choices separately.
- [x] Report means, medians and sample sizes across all BP thresholds and distinguish earned characters from scaled controls.
- [x] Recheck outliers, validate the interactive evidence and present recommendations for designer review.

[Review 60 results](BUILD-REVIEW-60.md) · 64 starting archetypes, 1,180 dungeon visits, 640 matched Guardian pairs and all 13 BP benchmarks. Closed without changes to player progression, difficulty or Flee. Development choices remain with the player. No separate sustain review is planned.

## Codex Plan · Build Review 59 — Enemy defensive progression and combat pacing

Goal — Check when Enemies can defend against a second attack, test archetype-specific alternatives under SRD 42 and compare high-BP pacing with earned Journey Builds.

- [x] Audit all 64 archetypes and 12 packages for legal openings, repeated protection and alternatives to Defend.
- [x] Prototype funded growth, complementary wound windows and selective [Automatic] use outside the playtest.
- [x] Reproduce Review 58 baselines, compare matched fights, investigate long fights and check AI decisions.
- [x] Check rules and browser regressions and prepare an interactive comparison for designer review.

[Review 59 results](BUILD-REVIEW-59.md) · 3,072 packages and 1,424 matched pairs. Approved after Review 60 for playtest 0.8.36. New Journeys use the defensive growth rules. Existing saves retain their recorded generator.

## Codex Plan · Build Review 58 — SRD 42 integration

Goal — Apply the published rules to the playable simulation, offline reference, generation and saved decisions. Keep the playtest release separate for designer approval.

- [x] Synchronize the rules snapshot, effective Health thresholds and Wounded text.
- [x] Resolve Automatic choices and match Reaction outcomes by trigger, recipient and effect.
- [x] Check generation, replay, direct saves, desktop and phone interaction, and repeat matched pacing trials.
- [x] Document findings and submit the integrated local candidate for review.

[Review 58 results](BUILD-REVIEW-58.md) · 3,328 matched trials and 1,152 Automatic movement comparisons. Approved for integration in 0.8.35. Start a fresh Journey for SRD 42. The Deployment Round precedes Round 1.

## Codex Plan · Build Review 57 — Combat and Recovery decisions

Goal — Give players direct controls for each choice, preselect legal starting Boons, and keep historical choices reproducible without exposing permutations in the playtest.

- [x] Separate placement, Summoning and Boon choices. Avoid enumerating starting Boon and companion combinations.
- [x] Group Actions, Reactions and delayed releases. Stage manual Remove, targeting and AP choices. Separate Equipment from movement.
- [x] Select eligible patients directly in Downtime and preserve the limited-use cost and confirmation.
- [x] Verify old and new save choices, late-game decision counts, desktop and touch. Provide captures for designer review before publication.
- [x] Use the existing ✓ and – text characters for the new multiple selections. Keep native checkbox behavior.

[Review, scope and verification](BUILD-REVIEW-57.md) · Approved for integration in 0.8.34 with text checkmarks and all eligible starting Boons selected.

## Codex Plan · Build Review 56 — Enemy-first combat survival at 200 BP

Goal — Reproduce the Review 55 openings, isolate the effect of regular turn order, test counterplay with legal player decisions and check the long 125 BP exchanges. Keep the study separate from the live release.

- [x] Reproduced all 320 fights and paired them with reversed turn order after deployment. Verified equivalent 200 BP packages across 128 seeds.
- [x] Traced opening AP, Attacks, Defends, positive opposition and first turns. Tested distance, defensive movement, Vanishing Step, declining Defends and activating Old Coins.
- [x] Retested with fresh rolls for all 64 archetypes. Extended all seven 125 BP time limits to confirmed outcomes.
- [x] Checked the actual deployment controls with six Boons. Reviewed the [findings](BUILD-REVIEW-56.md) and all 320 interactive comparisons. No balance or interface changes released. Proposed deployment improvements await designer review.

## Codex Plan · Build Review 55 — Enemy Build generation and archetype progression

Goal — Replace fixed Enemy promotions with connected, varied plans for all 64 standard archetypes in all 12 packages. Apply the approved design in new Journeys and keep existing saves on their recorded generator.

- [x] Audit the guide, standard purchases, independent streams, budgets and alternate survival routes.
- [x] Build a candidate with archetype-specific growth, meaningful variations and no compulsory generic promotion.
- [x] Verify construction, pricing, repeatability, tactic coverage, counterplay and response to disruption. Compare matched openings and completed fights, including Review 54 checkpoints.
- [x] Run regression and playable checks, document iterations and deliver examples for designer review. Publication requires approval.

[Local results and recommendations](BUILD-REVIEW-55.md) · 960 matched solo comparisons and 68 additional stress encounters. Approved for integration in 0.8.33. Use v15 in new Journeys and keep v14 saves on their recorded recipe.

- [x] Published [0.8.33](https://github.com/Chad-Bearsmith/MUTTS-Crawl/commit/2bbd5cc918f6bb471be534610a99435def370f1c). [Release checks](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/51232063861) passed 433 engine tests, 96 browser tests and full playable verification. Verified five production files on Pages. Tested live encounter generation, offline reload, export and deployment on desktop and emulated touch. The same standard opponent correctly had Coin Sidestep on v15 and Pocket Coin on v14.

## Codex Plan · Build Review 54 — Long-term progression and difficulty scaling

Goal — Explain long losing streaks and assess recovery on 0.8.32. Keep all diagnostics local and preserve approved rules.

- [x] Reproduce the long Journeys and verify BP Power, encounter selection, permanent growth and effects of equipment.
- [x] Compare matched guardian encounters, alternative tactics, spending paths and changes in enemy strength.
- [x] Exercise real recovery options including other dungeon entrances and repeated overworld encounters.
- [x] Check persistence, desktop and touch play. Deliver findings, evidence, limits and next decisions for review.

[Local results and recommendations](BUILD-REVIEW-54.md) · 970 dungeon visits, matched combat tests, and offline checks. No rules or release changes.

## Codex Plan · Build Review 53 — Repeated personal Banes

Goal — Keep one personal Flaw per Bane and target. Retain the original Tags, add one Magnitude per repeat, and allow a fresh roll after full removal. This review starts fresh without converting existing saves.

- [x] Implement combat and Downtime offers, acceptance, recovery previews and fresh save persistence.
- [x] Test long Journeys, Wealth, Relief, reapplication and separation from Independent and Enemy Flaws.
- [x] Check the engine, build and actual interface on desktop and touch. Present results locally for review before publishing.
- [x] Completed [Build Review 53](BUILD-REVIEW-53.md) locally. Verified 428 engine cases, 96 browser cases including one isolated rerun, 372 dungeon visits and a separate 100-visit comparison. The designer approved +1 Magnitude per repeat without weighting by Magnitude.
- [x] [GitHub Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/51213163104) passed 429 engine tests, 96 browser tests and the full playable checks. Published [0.8.32](https://github.com/Chad-Bearsmith/MUTTS-Crawl/commit/93b32d4d04dc94db2f094ae423bbff19f5c43fe0). Live HTML, script, style sheet, manifest and service worker matched the release files. Verified Bell Jumper on Pages with emulated touch. Jangled Nerves advanced from 11 to 12 with Loose Thread 5 eligible, stayed a single Flaw at 650 Wealth and survived offline resume and export.

## Codex Plan · Build Review 52 — Consequence Accumulation & Recovery

Goal — Determine when a player can recover from personal Consequences, what happens if they keep accumulating, and whether treatment changes the outcome of future encounters. Keep any balance or service screen proposals local.

- [x] Reconcile eight-visit histories, relief credits and removal costs for 256 earned saves. Recheck the four long Journey checkpoints from Review 51.
- [x] Compare Training alone, paying from surplus, reserving for removal and weakening after Training in matched branches. Isolate the late Coin Diver fights.
- [x] Exercise free, paid, strongest and duplicate treatment on desktop and touch Chromium, including cancelled confirmations and offline resume.
- [x] Review findings and deliver the evidence, playable examples, limits and proposed next steps. See [Build Review 52](BUILD-REVIEW-52.md).

## Codex Plan · Build Review 51 — Overworld Exploration, Travel Pacing & Mobile Performance

Goal — Check local and remote travel, repeated dungeon visits, entrance availability, movement and mobile performance on 0.8.30. Use the approved assets and leave the playtest unchanged.

- [x] Checked 516,096 town-to-site routes across 64 worlds and three entrance counts. Reproduced earlier travel times and walked matched repeat visits via two towns.
- [x] Ran 214 main dungeon visits across three Journeys, checked 33 new arrivals separately and verified all 32 entrances at capacity. Rechecked 6,912 Enemy replacements.
- [x] Verified keyboard, touch, region changes, stopping, fullscreen and offline restoration in isolated Chromium. Passed 51 focused tests and 12 fullscreen tests. Physical phone performance remains unverified.
- [x] Delivered [Build Review 51](BUILD-REVIEW-51.md) and [reproduction steps](../scripts/review51/README.md). Verified five interactive map examples and seven saves at two widths. The review itself made no game changes.
- [x] Approved 2,048-cell disconnected-ground check published in [0.8.31](https://github.com/Chad-Bearsmith/MUTTS-Crawl/commit/c49bb5e31b73905b8103520801e2528cf787019a). Replayed all sampled disconnected and control paths and eight browser cases. [Pages verification and deployment](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/51202070439) passed. Live HTML, JavaScript and worker matched the tested files.

## Codex Plan · Build Review 50 — Opening Combat Survival & Defensive Readiness

Goal — Reproduce the nine first-turn defeats, isolate Initiative and access to defense, test changes with matched dice, then check fresh and earned characters on unseen matchups. The local study used 0.8.30.

- [x] Rechecked all nine searches and 864 matched rerolls. Audited 2,048 starting drafts and 1,536 independent test openings. Checked placement through 552 paired fights and 128 direct guardian approaches.
- [x] Tested five builds in 1,280 openings, revised Thorn Hedge and checked 128 additional draft variants across two independent sets of 512 and 1,024 openings. Returned to the original cases and documented unfavorable changes.
- [x] Verified Coin Diver in three paths on desktop and touch Chromium, including offline resume. Passed 74 focused tests and verified both report widths and the study save. Delivered [Build Review 50](BUILD-REVIEW-50.md) and [reproduction steps](../scripts/review50/README.md). No production changes.
- [x] **Closed by designer decision without gameplay changes.** Preserve resource and wound Restrictions, alternative defenses, Upgrade choices and ranking, and all current combat rules. No integration or release is pending for Review 50.

## Codex Plan · Build Review 49 — Combat Pacing, Stalemates & Enemy Intelligence

Goal — Identify prolonged combat causes, measure decision and result load, and compare legal Enemy choices in matched fights on 0.8.30. Keep gameplay changes separate for approval.

- [x] Measured 2,119 guardian encounters and reproduced all six long fights. Replayed 30 tactical branches and tested the Town Crier targeting condition, save restoration and Flee.
- [x] Ran both player policies in 384 matched setups. Extended six observations, compared four Enemy decision variants, checked 146 deployment choices and searched the remaining 14 opening decision trees.
- [x] Measured the 22,003 result confirmations. Verified Flee, the log, a four-result queue, offline resume and town return in isolated desktop and phone-sized touch Chromium. Passed 48 focused tests and verified 14 save downloads at two report widths.
- [x] Delivered [Build Review 49](BUILD-REVIEW-49.md) and [reproduction scripts](../scripts/review49/README.md). Recommend reviewing opening defenses next. No published changes.

## Codex Plan · Build Review 48 — Full Journey Playtesting

Goal — Compare real spending paths from fresh drafts through repeated expeditions in 0.8.30. Keep all experiments local and preserve current mechanics, saves and published files.

- [x] Completed 256 matched Journeys across all 64 starters with 2,048 checked returns and 2,119 guardian encounters. Reconciled payouts, transactions, loss, Training and save continuity.
- [x] Compared 120 fresh opening fights, three direct routes, four alternative tactical runs, six paired Independent purchases and three extended Journeys. Revisited all six capped fights, the Town Crier Reward and the Lock Warden spending decision.
- [x] Checked Training, purchase, offline Fusion, Consequence and Rest in desktop and emulated touch Chromium. Verified every visit and all eight sample downloads at two report widths.
- [x] Delivered [Build Review 48](BUILD-REVIEW-48.md) and [reproduction scripts](../scripts/review48/README.md). Recommend reviewing combat pacing and stalls next. No change to prices, balancing, player saves or the live game. Human play and physical handset behavior remain open.

## Codex Plan · Build Review 47 release

Goal — Publish 0.8.30 to GitHub Pages with the approved Wealth, generation and Equipment Fusion rules.

- [x] Record approval, update the player guide and preserve the reviewed game files.
- [x] [GitHub Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/51169862570) verified and deployed 191e28f with 421 automated tests and 96 browser tests passing. The first run exposed a phone fullscreen timing issue. Added a regression test and measured the frame on successful entry. Nine published files matched the build. Live checks covered high-tier purchases, linked Fusion, pending Upgrade reload, Sunken Kiln Wealth and save recovery. The emulated phone updated from 0.8.29 at the title, retained the original Journey, shelf and prices and reopened offline.

## Codex Plan · Build Review 47 — Wealth and Equipment Fusion

Goal — Make high-tier rewards and purchases work together without changing Equipment prices. Keep this review local until approval.

- [x] Compare fresh and high-tier combat, group, objective and treasure payouts across 9,216 generated visits.
- [x] Generate Equipment through 300 BP. Check prices, saved stock, active visits and loot forfeiture on 40 synthetic routes.
- [x] Fuse durable Equipment with an optional Tag Upgrade, preserving ownership, links and restrictions across 320 pairs and 1,280 resulting choices.
- [x] Verify 1,024 archived saves, active visits, the high-tier purchase flow and Fusion on desktop and emulated phones. All 421 rules and save cases passed. All 95 browser cases passed across the full run and focused reruns. The packaged play checks passed in stages.
- [x] Designer approved [Build Review 47](BUILD-REVIEW-47.md) for release with the current Equipment prices.

## Codex Plan · Build Review 46 release

Goal — Publish 0.8.29 on GitHub Pages. Preserve existing prices and saved shelves.

- [x] Record approval, update the player guide and prepare the reviewed Market and BP Power changes for publication.
- [x] [GitHub Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/51153415396) verified and deployed a4ca70d. All 414 tests and 91 browser cases passed. Nine published files matched the release. Live desktop and emulated phone checks passed for Pearl Adder and Ice Lance purchases, reload, resale, import, export and combat resume. The emulated phone updated from 0.8.28 at the title screen and preserved the original Journey, shelf and prices offline. Five local dungeon clears refreshed the Market once each and four unsuccessful attempts preserved stock and sold flags.

## Codex Plan · Build Review 46 — Procedural Equipment

Goal — Test town generation and party-wide difficulty scoring across the 64 starter archetypes. Preserve existing treasure, trader stock, prices, threshold tables and previous save decisions.

- [x] Audit the Tag library and establish the [Equipment Design & Generation Guide](EQUIPMENT-DESIGN.md).
- [x] Implement varied, ownership-aware Market offers including Independent purchases and test linked equipment.
- [x] Count permanent Independent Skills, exclude all Equipment, and verify old saves, held stock and new encounters.
- [x] Test all starter archetypes, mechanics, state and interface. The designer approved [Build Review 46](BUILD-REVIEW-46.md) for release with the existing Equipment prices.

## Codex Plan · Build Review 45 — Equipment, Markets and difficulty scaling

Goal — Test earned Equipment and generation variety across all 64 starter plans on 0.8.28. Keep the review local until design approval.

- [x] Reproduce matched town returns, ownership and duplicate treasure outcomes. Count distinct mechanics and tactical roles separately from names and BP.
- [x] Compare the same item kept, used, transferred where legal or sold before new encounters. Check changes in eligibility, actual encounters and outcomes.
- [x] Prototype restock and variety options. Preserve price bands, restock timing, shelf stability and hidden power thresholds. Check purchases, transfer and resale.
- [x] Record [results and decisions for review](BUILD-REVIEW-45.md) with an offline explorer. The designer approved ownership-aware Market rotation with existing prices and restock timing, and retaining the current dungeon treasure rules. The designer resolved the remaining Equipment and BP Power questions in Review 46. No production changes in Review 45.

## Codex Plan · Build Review 44 release

Goal — Publish direct Journey saves as 0.8.28 and verify conversion, recovery and offline play.

- [x] Record release approval, update the player guide and check the release against the reviewed build.
- [x] [GitHub Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/51132299272) verified and deployed 5a89f40. Nine Pages files matched the release. Desktop and emulated phone checks passed for new and imported Journeys and resuming combat at Deployment. The 0.8.27 worker updated at the title, preserved the original export and reopened the converted Journey offline after leaving town.

## Codex Plan · Build Review 44 — Save reliability and long Journeys

Goal — Save the current state directly, independent of Journey length. Keep the previous committed state for local recovery and validate portable files separately. This supersedes the Review 44 proposal to raise the lifetime replay limits.

- [x] Reproduce the 0.8.27 boundary failures and compare the earlier replay-based proposal.
- [x] Replace lifetime recording in play with versioned state, direct exports, atomic recovery and conversion of existing v17 Journeys.
- [x] Check exact continuation, very long routes, pending choices, interrupted storage, invalid imports, multiple tabs, offline play and performance.
- [x] The designer approved the [direct save review](BUILD-REVIEW-44.md) for release.

## Codex Plan · Build Review 43 — Full Journey and progression audit

Goal — Review 0.8.27 across all 64 starting archetypes before proposing changes to play.

- [x] Match two eight-visit routes per starter, replay the saves, and follow eight pairs through sixteen objective attempts. Check the markets, purchases, Fusion, Independent participation, outdoor regeneration and dungeon exits.
- [x] Separate first-visit treasure and drainage effects. Revisit difficult encounters with alternate tactics and other seeds. Keep higher-tier balance for human playtesting.
- [x] Exercise Training, Improvement, Evolution, Market, Fusion and Continue in the production client. Reproduce long-save failure separately and record the [audit and proposed priorities](BUILD-REVIEW-43.md).
- [ ] Decide on save protection and the next gameplay experiments. No gameplay or release changes in this review.

## Codex Plan · Build Review 42 release

Goal — Publish the approved Independent archetypes and Flaws as 0.8.27 and verify the game and offline update path.

- [x] Record the approval and update player guidance. Preserve the reviewed generator and existing Journey decisions.
- [x] [GitHub Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/51106505805) verified and deployed 11fedac. The live HTML, script, CSS, service worker, manifest and icons matched the release. Live desktop and emulated phone checks passed for offline Continue, unchanged v12 exports, v13 creation and both versions of Wisp. A staged 0.8.26 to 0.8.27 PWA update waited for the title screen and reused cached audio.

## Codex Plan · Build Review 42 — Independent Flaws and archetypes

Goal — Give Independents thematic weaknesses of varied impact and expand the decisions they offer in combat. Keep starter and Reward odds, separate FP funding, and the 0.8.26 playtest intact.

- [x] Compare all nine BP limits. Check exact funding, role eligibility, genuinely distinct alternatives, shared Skills and progression.
- [x] Exercise the new roles in combat and compare matched fights against the prior generator and withheld signatures. Verify 114 examples and repeat Veil with different target choices.
- [x] Check old saves and new Journeys, desktop and touch play, production build and regressions. Type checks, 398 game tests, 84 browser tests and playable Journey checks passed.
- [x] Designer approved [Build Review 42](BUILD-REVIEW-42.md) for the playtest.

## Codex Plan · Build Review 41 release

Goal — Publish the approved Independent Skill expansion as 0.8.26 and verify new and existing Journeys.

- [x] Record designer approval, update the player guide and prepare the release without changing the reviewed generator.
- [x] Verify the release build and publish to main. [GitHub Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/51085640446) deployed 4f7b0c7. The live HTML, service worker, script and CSS matched the staged files. Desktop and emulated phone checks verified v12 exports, v11 and v12 Reward choices and Wisp spending its own AP while Rowan kept both. An active v11 Journey updated at the title and resumed offline with Flare intact.

## Codex Plan · Build Review 41 — Independent Skill variety

Goal — Expand tactical variety across starting and rewarded Independent Skills. Keep ownership, rarity, progression, existing saves and the approved 0.8.25 playtest intact.

- [x] Give all eight starting partnerships multiple appropriate responses. Expand the Reward pool with distinct jobs, conditional options and legal ways to use the first opportunity without owner AP.
- [x] Count behavior, Tag combinations and Flaws separately. Test matched opponents, real response windows, growth, costs and save replay. Rework weak or unreachable combinations.
- [x] Verify the release build and provide examples and measurements for designer review before publication. [Build Review 41](BUILD-REVIEW-41.md) covers 34 Reward roles, 33 starter pairings and 74 generated examples. Type checks, 390 game tests, 84 browser tests and the playable Journey suite passed. The designer approved this revision for release.

## Codex Plan · Build Review 40 release

Goal — Release the approved Independent Skills, Wounded percentages and centered title in 0.8.25. Preserve existing Journey purchases and the approved title artwork.

- [x] Verify the new Journey generator and saved choices, Wounded labels and title position at both pixel scales. The lettering spans 500 native pixels of a 638-pixel image. Its center now sits at x=480 on the 960-pixel frame. Seed 853, Build 1 retained its alternate Independent Reward and exact Flaws when exported under both v10 and v11.
- [x] Type checks, 386 game tests, the production build, 84 browser tests and playable Journey checks passed. The first browser run lacked eight asset manifests in the temporary copy. All checks passed with the complete reference set. Tests covered desktop and emulated phone offline play, 576 dungeon completions, 6,912 refills and 12 tiers.
- [x] Publish to GitHub Pages and verify the live game. [Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/50984193240) deployed 82ba130. Live HTML, script, CSS and service worker matched the production build. Desktop and emulated phone checks confirmed alignment, new v11 saves and v10/v11 Independent Reward choices. An active 0.8.24 Journey updated at the title and resumed offline with [Under 70% Wounded] on Tail Fin.

## Codex Plan · Build Review 40 — Independent Skill generation, Flaws and synergy

Goal — Give each starting and rewarded Independent a useful role at its actual AP cost, with varied weaknesses that fit its job. Preserve the approved budgets, rarity and previous Journeys. Review locally before publication.

- [x] Audit purchase relationships, reach, AP, funding and exposure to attacks across both sources.
- [x] Iterate on candidate designs using the same Builds, enemies, seeds and policies. Check direct effects and tradeoffs.
- [x] Verify ownership, progression, replay, recovery and compatibility. Present tested examples and any remaining limitations.
- [x] Check bound Under and Over percentages through Party details on desktop and emulated touch. Keep pricing and replay labels unchanged.

[Build Review 40](BUILD-REVIEW-40.md) is approved. The sample covers 64 starters and 768 pairs of Independent Rewards. In 1,024 matched Basic Foe encounters, wins changed from 278 to 287 for starters and 396 to 399 for Rewards. All 386 game and 83 browser tests passed. Higher tiers were checked for grant compatibility. The approved changes are included in the 0.8.25 release plan.

## Codex Plan · Build Review 39 release

Goal — Publish the approved personal Consequences and standard Enemy Flaws in 0.8.24. Keep earlier Journeys on their recorded generator and preserve specialist and Independent designs.

- [x] Verify the v10 generator and replay a pending offer, cancellation, survival, loot forfeiture and treatment on five v9 and five v10 Journeys.
- [x] Check the release build, 381 game tests and 83 browser tests. The regional route uses seed 17, draft two to cover both clearances with the new Enemy Builds.
- [x] Publish to main and verify the Pages deployment, live files and saved Journey behavior. [Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/50956543285) verified and deployed 78651e2. The live HTML, script, CSS and worker matched the repository-root production build. Desktop and emulated phone checks covered creating and exporting v10 Journeys, reloading pending offers, survival and treatment. A paired 0.8.23 to 0.8.24 update waited for the title. After one fresh install timeout, the live offline retry passed with the original v9 Rattled offer, 55 FP and 550 Wealth removal price.

## Codex Plan · Build Review 39 — Consequence pricing and Flaw variety

Goal — Choose personal Tags and Magnitude before calculating FP. Let player and Enemy weaknesses vary from characterful details to serious vulnerabilities. Preserve a viable strategy and exact Enemy funding. Review locally before release.

- [x] Implement context-based severity and FP pricing, including Downtime. Review opportunities for mechanical variety.
- [x] Compare seeded fights, follow-up encounters and graded Enemy weaknesses. Verify every standard archetype and tier.
- [x] Test legal treatment, older saves, replay and regression cases. Present examples and remaining tradeoffs.

[Review 39](BUILD-REVIEW-39.md) and its [reproduction notes](../scripts/review39/README.md) supersede the earlier mild-only direction and fixed personal price. Local v10 checks cover 1,428 personal offers, 1,536 paired Enemy fights, 619 paired retries after native offers, 384 matched vulnerabilities and 2,304 generated Enemy Builds. Approved for 0.8.24. New Journeys use v10. Earlier Journeys retain their own generator.

## Codex Plan · Build Review 38 — Personal Consequences

Goal — Expand the ways a defeat can leave a flavorful, occasional weakness while preserving the 55 FP cost, effective treatment, and a fair return to play. Review only.

- [x] Replay actual losses and tie each new effect to a relevant event and lasting mechanic.
- [x] Compare matched retries and later fights, check repeat defeats and developed characters, then refine the selection.
- [x] Verify treatment, replay, and regression behavior. Provide a reproducible pilot for review.

[Review 38](BUILD-REVIEW-38.md) and its [reproducible pilot](../scripts/review38/README.md) cover 1,428 paired retries, 805 comparisons against a different opponent, 7,246 eligible purchases and 99 regression checks. The fourth iteration offers ten families. Superseded by the approved Review 39 pricing and severity rules.

## Codex Plan · Build Review 37 — Procedural Flaw pilot

Goal — Test procedural Flaws for Chain Hound, Spindle, Kiln, Molting and Leech alongside lasting personal Consequences. Keep the experiment isolated from the playtest. Ordinary Flaws should add flavor and occasional weaknesses. Reserve major combat effects for deliberately designed encounters.

- [x] Validate legal purchases and Skill references, budget, activation and continuing utility.
- [x] Compare matched fresh fights with different policies and controls. Refine weak relationships and check a second sample.
- [x] Verify Consequences, treatment, old save replay and present the pilot for review.

[Review 37](BUILD-REVIEW-37.md) compares 1,920 matched cases and 805 retries. The designer approved Enemy iteration 5 and personal iteration 6 for this pilot. The [pilot](../scripts/review37/README.md) passed 99 focused regression tests and four Journey replay checks. No release changes.

## Codex Plan · Build Review 36 — Flaw generation and design

Goal — Review how generated Flaws interact with Skills and propose standards for meaningful weaknesses. Keep the playtest unchanged during review.

- [x] Audit 6,144 standard Enemy Builds, situational encounters, both Independent sources and personal Consequences. Check FP funding, source, recipient and treatment.
- [x] Compare 4,096 seeded matchups with and without the Basic Foe's Flaws. Try nine proposed packages across five Enemy archetypes. Run 48 focused rules tests.
- [x] Draft the [Flaw Design & Generation Guide](BUILD-REVIEW-36.md) and provide [reproducible studies](../scripts/review36/README.md). The guide and pilot are proposals for review. No release or save changes.

## Codex Plan · Build Review 35 release

Goal — Publish 0.8.23 with the approved completion rule. Supersede the study resale proposal. Keep the existing 25% rate.

- [x] Verify every departure, secured purchases, transfers, combat Rewards and replay across the release boundary.
- [x] Check durable Consequences, transaction feedback, last Attack warnings and desktop and phone controls.
- [x] Run release checks. All 376 rules tests, 83 browser cases, playable checks and six targeted economy scenarios passed. The 640-visit repeat test retained no loot.
- [x] Publish to main and verify GitHub Pages online and offline. [Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/50934667117) verified and deployed 588ca6d. The served HTML, JS, CSS and worker matched the tested build. On Pages, desktop and emulated phone checks passed for the Journal, early exit, secured trader balances, legacy Market dependency, Fusion loss and completed Seal. An open 0.8.22 Journey updated automatically at the title, resumed offline in the Kiln and forfeited 5 Wealth and two items on retreat.

## Codex Plan · Build Review 35 — Economy, Wealth, Markets & Fusion

Goal — Check what a player can earn, keep and spend in the released game. Reproduce safe treasure farming and compare remedies without applying unapproved changes.

- [x] Reconcile real wins, treasure, purchases, forfeiture and restocks across new Journeys.
- [x] Compare starting purchases and Fusion in matched fights. Audit eligibility, fees, Independent ownership, secondary losses and high-BP price steps.
- [x] Test alternative resale rules against the same loot, including repeated early returns. Check impacts on regular explorers.
- [x] Deliver reproducible results and decision points for the designer. Keep all experimental rules isolated.

[Review 35 findings](BUILD-REVIEW-35.md) · Measured 12 resale models, replayed 320 matched visits for each finalist and extended the combined proposal to 640 visits. Verified the Market issue on desktop and phone. The designer chose completion-based loot retention in place of reduced resale prices and approved the Consequence and transaction changes.

## Codex Plan · Build Review 34 — Dungeon Generation & Exploration

Goal — Measure what changes from one Expedition to another and what a player gains by exploring. Use only the current approved artwork. Keep any design changes in an isolated study until reviewed.

- [x] Compare fresh and repeat visits to both locations across regions, floor counts and encounter budgets.
- [x] Check routes on the movement grid, optional rewards, traders, guardians, water, theme consistency, return paths and saved progress.
- [x] Compare matched player decisions and Downtime. Test promising changes in isolation and recheck outliers.
- [x] Review desktop and landscape phone play, deliver reproducible findings and identify decisions for the designer.

[Review 34 findings](BUILD-REVIEW-34.md) · Designer approved distinct final objectives, a targeted Kiln corridor, stable object focus and Owned at traders. 0.8.22 passed the approved route comparison, v8 replay, desktop and phone checks and local release suite. [Actions](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/50925806471) verified and published 85ccf8c. Public HTML, script, CSS and offline worker matched the build. Confirmed v8 and v9 imports, desktop and phone controls, trader and chest focus, final Journal prompts and offline resume on Pages. Carry equipment resale into the economy review.

## Codex Plan · Build Review 33 — Bane-only Environmental Zones

Goal — Add varied local hazards while preserving the exact encounter gates, layouts, drainage, themes, guardian safeguards and existing Journey replays.

- [x] Design alternatives for hazardous placements in every theme and outdoor field. Keep beneficial placements intact.
- [x] Check effect synergy, safe deployment, movement, removal, turn starts, Enemy choices and visit persistence. Measure the actual mix and compare placement with the previous generator.
- [x] Run the full local release suite and verify saved games online and offline with the approved EZ interface.
- Release 0.8.21 on main through the Pages workflow. Verify the published files and both save generators.

## Codex Plan · Build Review 32 — Environmental Zone archetypes

Goal — Give all 34 sources procedurally varied tactics while retaining the approved themes, encounter rates, counterplay and EZ interface.

- [x] Compose effects from constrained roles, bind each roll to its site or visit and preserve existing Journey replays.
- [x] Audit every outcome for mechanical variety, synergy, positioning, guardian limits, timing and removal. Check seeded maps and real combat replays.
- [x] Test desktop, mobile, offline saves and the full release suite. Reuse the approved interface and artwork.
- Release 0.8.20 on main through the Pages workflow. Its run records verification and deployment. See [archetype rules and checks](BUILD-REVIEW-32.md).

## Codex Plan · Environmental Zones release 0.8.19

Goal — Ship the approved 31d, 31e and 31f v2 design in generated Journeys.

- [x] Bind sources, opponents and artwork at creation. Respect the flood gates, visit themes, guardian rules and replacement seeds.
- [x] Connect the approved centered EZ frame, inspection, legal targeting and Enemy decisions. Keep existing save replays stable.
- [x] Exercise earned removal, deployment, movement, drainage, replay, UI and offline operation. Run the release checks.
- Release on main through the Pages workflow. Its run for this commit records the checks and deployment result. See [release checks](ENVIRONMENTAL-ZONES.md#release-checks--0819).

## Codex Plan · Build Review 31f — Environmental Zone lettering

Goal — Keep the adaptive inset and replace the drawings with existing game lettering. Submit for designer review before integration.

- [x] Compare EZ, i and ? in identical encounters without resetting the turn.
- [x] Review padding, occupied columns, inspection and the target list at gameplay scale.
- [x] Center the visible EZ lettering inside the unchanged frame. [31f v2 and the combat study approved](VISUAL-REVIEW.md#build-review-31f--environmental-zone-lettering). Live playtest unchanged.

## Codex Plan · Build Review 31e — Interactable sources, Enemy decisions and inspection

[Combat review and evidence](BUILD-REVIEW-31E.md) · Combat review complete locally. Targeting, Enemy decisions and inspection approved with the centered 31f v2 EZ marker. The nine drawings are retired.

Goal — Exercise source targeting, movement and removal in actual combat. Show new inspection artwork only in a separate review.

- [x] Verify legal targets, shared Magnitudes, timing, replay and the Battle Log.
- [x] Test Enemy positioning and choice of effect against varied occupants, range and AP.
- [x] Check free inspection under affected banners, crowded fields, keyboard, touch and native scale.
- [x] Submit the tested review before publication.

## Codex Plan · Build Review 31d — Dungeon themes and encounter frequency

[Guide and results](ENVIRONMENTAL-ZONES.md) · [Isolated study](../scripts/zone-study/themes/plan.mjs) · Approved. No playtest release.

Goal — Give a single generated dungeon one consistent environmental theme and one to three related designs. Reduce the frequency of environmental encounters.

- [x] Expand the authoring and generation guide. Keep repetition that helps players recognize an effect.
- [x] Compare generator revisions across fresh and repeat visits. Verify geography, field identity, drainage, deployment bounds and replay.
- [x] Check representative fights, shared effects and interaction, then record measured results and remaining limitations.
- [x] Deliver a guide and evidence for review. Keep proposals outside the playable build and do not publish assets.

## Codex Plan · Build Review 31c — Environmental Zone generation audit

Goal — Measure how often the proposed Zones appear, affect combat and can be targeted.

- [x] Retire both Study 02 icon designs. Keep clear columns unmarked.
- [x] Compare the draft with SRD rules, generated sites, flood gates, visit strategies and deployment limits.
- [x] Replay paired battles, check access to Remove and isolate integration gaps. See the [audit](BUILD-REVIEW-31C.md).
- [ ] Review the findings before revising the generator or proposing artwork. The playtest still uses dungeon Mist only.

## Codex Plan · Build Review 31b — Environmental Zones

Goal — Generate original sources, include [Interactable] and mark only affected Combat Zones.

- [x] Separate the designer’s reference examples from original proposals in the [design and generation guide](BUILD-REVIEW-31B.md).
- [x] Verify the shared source, all four Remove variants, occupancy, site draws, drainage and two deployment policies.
- [x] Compare two banner treatments in deployment, combat and crowded formations. Verify complete removal leaves no controls.
- [x] Both banner treatments rejected. Review 31c evaluates the proposed mechanics. Integration remains pending.

Study 01 and its icon set are superseded by the centered EZ marker.

## Codex Plan · Build Review 30 — Selections, Markets and Environmental Zones

Goal — Apply SRD 40–41 selection timing, refill town shelves on dungeon completion and evaluate the eleven proposed Environmental Zones in isolation.

- [x] Check the published changes, Automatic matches, deferred choices and prior decisions.
- [x] Separate town sales from battle payouts. Verify retreat, clear, lift, dungeon merchants and v17 replays.
- [x] Exercise the proposed layouts and rules, identify targeting and visibility gaps and keep proposals outside the playable build.

[Review 30](BUILD-REVIEW-30.md) · Release scope for 0.8.18 covers selection rules and town Markets. Publication and live file checks passed. The earlier exclusion of [Interactable] was superseded in Review 31b.

## Codex Plan · Build Review 29b — Regional geography and routes

Goal — Vary geography and actual routes, keeping two starting dungeons per region and the existing approved art.

- [x] Replace the parallel rivers and fixed loops. Compare the same 32 seeds before and after.
- [x] Test finished crossings, encounter access, growth, replay and desktop and emulated phone movement.
- [x] Deliver a standalone walk and side-by-side charts for designer review.
- [x] Release the approved regional map for new Journeys and verify both regional and valley replays.

[Review 29b findings](BUILD-REVIEW-29b.md) · Approved for playtest 0.8.17. Check remote routes and physical phone performance during playtesting.

## Codex Plan · Build Review 29 — Overworld Generation & Exploration

Goal — Evaluate one connected 384 × 256 world with eight regions and existing approved assets. Keep the study separate from live Journeys.

- [x] Generate repeatable worlds. Test real movement, collision, dry placement, return routes and three dungeon densities.
- [x] Exercise completion, retreat, refill budgets, surviving encounters, new entrances, save replay and map capacity.
- [x] Verify desktop and emulated landscape phone controls, strict scaling, offline resume, regression tests and the standalone walking study.

[Review and reproduction](BUILD-REVIEW-29.md) · Two starting dungeons per region accepted for Review 29b. The original layout remains a measurement baseline.

## Codex Plan · Build Review 28 — Multitarget Remove

Goal — Choose recipients before optional conditions. Keep the approved Reaction behavior, command safeguard, encounter budgets and single-target choices.

- [x] Reuse the removal picker, enforcing each target’s flexible Tag capacity alongside automatic named matches and unrestricted Multiremoval.
- [x] Verify immediate and delayed declarations, automated choices, saved decisions and equivalence with the 7,035-choice case.
- [x] Test the Journey and interface, document results and prepare the change for playtest review.

[Results and reproduction](BUILD-REVIEW-28.md) · The designer approved the picker for playtest 0.8.16. All 330 automated tests, 81 browser tests and the desktop and phone playthrough checks passed locally.

## Codex Plan · Build Review 27 — High-tier mechanical stress

Goal — Exercise the current combat engine at high totals and under heavy decision loads. The designer retired comprehensive late-game balance simulations as a prerequisite. Keep the approved encounter budgets, earning rules and AI intact.

- [x] Run reproducible solo and group probes. Separate opening defeats, user choices and automated commands.
- [x] Investigate long fights and Reaction chains. Check escape, replay, high-value arithmetic and decision costs.
- [x] Recheck outliers and document examples, limitations and the design decisions needed before changing play.

[Results and reproduction](BUILD-REVIEW-27.md) · All 1,536 full fights completed. Keep the current [Innate] rule. Each branch can respond independently. The designer confirmed the six-activation example. The designer retained the execution limit. Standard Enemy generation cannot produce four automatic Echo responders. Review 28 covers targeting. Review 27 left the difficulty schedule and live playtest unchanged.

## Codex Plan · Build Review 26 — Mandatory Tags

Goal — Apply SRD 38’s mandatory Tag exception to Improvement and Fusion. Extend it to Tag Rewards under the designer’s ruling and fund both Tags. Preserve existing saves.

- [x] Validate a single required change, recalculate the complete purchase and reject arbitrary or cascading edits.
- [x] Show the full choice and BP outcome, including paired removals, before confirmation.
- [x] Test earned choices, combat, replay and the interface. Prepare [0.8.15](BUILD-REVIEW-26.md) for main.

Release check — Require passing Journey checks and compare the live Pages entry, game bundle and service worker with the tested build.

## Codex Plan · Build Review 25 — Complete Tag Availability

Goal — Let players and Independents develop existing Skills with functional, compatible Tags across funded Rewards, Improvement and Fusion. Keep funded Restriction pricing as confirmed. Preserve the release generator for existing Journeys.

- [x] Replace the solo offer filter for new Journeys. Check timing, recipients, genuine Restriction credit, variable bindings, ownership and dependencies.
- [x] Test the three routes, including all 64 plans, selected combat declarations, optional exchanges, declining and replay. Compare earned access against all 171 Skill definitions.
- [x] Submit [Build Review 25](BUILD-REVIEW-25.md) with 166 confirmed definitions, 15,360 choices and 128 combat trials.
- [x] Apply the approved change for 0.8.14. Include [Unlucky] in all three routes. Exclude [Control] and [Versatile] from play. Confirm 167 definitions and preserve earlier Journey menus by generator version.

## Codex Plan · Playable Rebuild

[Playable Review 01](VISUAL-REVIEW.md#playable-review-01) is approved with Bestiary headshots. [The rebuild plan](PLAYABLE-REBUILD.md) covers the 0.8.6 release and its verification. The headless milestone below is historical.

## Codex Plan · Milestone 8.5 — One Journey

8.5 is intentionally unplayable. Finish the data first. Produce only a static status notice and leave the previous Pages playtest untouched.

- [x] Remove standalone entry points, combat Objectives and Objective-based Flaw relief.
- [x] Validate Journey creation, fixed identity, starting builds, inventory, town services and replay.
- [x] Require overland travel to both towns, dungeons and solo fights. Keep Environmental Zones in combat only.
- [x] Exercise seeded dungeon variants, fresh visits, Downtime, rewards and post-clear Training and Improvement.
- [x] Apply the landscape-only 960×540 integer scaling standard. Verify a blank five-Zone layout, safe insets, blocked input and resume without including gameplay in the build.
- [x] Check type safety, headless simulations and the absence of game assets or play routes in production.

Local verification passed the headless suite, type checking, the production build and five Chromium checks. Twelve seeded Journeys replayed 48 wilderness encounters. A separate twelve replayed 144 dungeon visits, including 29 clears, 38 Downtime Scenes and 24 Recovery Skill uses. The simple policy lost all 16 Guardian fights and accepted Consequences. Recheck Guardian difficulty with player decisions before tuning. No balance changes were made from this sample.

## Codex Plan · Asset Rebuild

[Batch 10c v1](VISUAL-REVIEW.md#batch-10c-v1) is approved. The [pre-integration coverage audit](ASSET-COVERAGE.md) is complete. [Playable Rebuild Phase 1](PLAYABLE-PHASE-1.md) covers generated dungeons, native movement, terrain rendering and overworld regeneration in the isolated rebuild. The remaining interface states are covered by Playable Review 01.

The designer approved [09d v2](VISUAL-REVIEW.md#batch-09d-v2) and the complete audio pilot, including both [10a v1 music loops](VISUAL-REVIEW.md#batch-10a-v1) and all six [10a v2 Pulse effects](VISUAL-REVIEW.md#batch-10a-v2). [Batch 10b v1](VISUAL-REVIEW.md#batch-10b-v1) is approved for the overworld, Flooded Belfry and Sunken Kiln. [UI Revision 2](VISUAL-REVIEW.md#ui-consistency-v2) is approved for the playable rebuild.

The [batch plan](ASSET-REBUILD.md) follows 8.5. [Batch 04d](VISUAL-REVIEW.md#batch-04d-v5) is approved, including the first 64 bases, Gallery, Rolled Builds and Begin Journey. [04e Party and Skill Management](VISUAL-REVIEW.md#batch-04e-v1) is approved. The [Begin Journey Wealth display](VISUAL-REVIEW.md#batch-04d-v6) is approved. [04f Settings, Saves and Recovery](VISUAL-REVIEW.md#batch-04f-v3) is approved. [04f v4 direct navigation](VISUAL-REVIEW.md#batch-04f-v4) is approved. [Batch 05 movement](VISUAL-REVIEW.md#batch-05-v1) is approved with combat icons and effects excluded. [Batch 06a](VISUAL-REVIEW.md#batch-06a-v1) has six approved drawings. [Batch 06b](VISUAL-REVIEW.md#batch-06b-decision) closed without approving recolors. Use original colors and prioritize distinct base designs. [06c v3](VISUAL-REVIEW.md#batch-06c-v3) has one approval, Ember Foundry E7. [06c v5](VISUAL-REVIEW.md#batch-06c-v5) approved both Ferry Crossing and Autumn Weir with their individual B1 palettes. Keepers’ Lights is dropped. [06c v6](VISUAL-REVIEW.md#batch-06c-v6) uses the agreed location-based battlefield selection. Formation layouts are approved. [07a v4](VISUAL-REVIEW.md#batch-07a-v4) approves the opaque 160×160 trees and refined roadside placement. The [Windmill Hills terrain and route map](VISUAL-REVIEW.md#batch-07a-v1) are approved as shown with v4 placement. [07b v5](VISUAL-REVIEW.md#batch-07b-v5) approves all eight location sprites and four connected waterways. [07c travel](VISUAL-REVIEW.md#batch-07c-v2) is approved with optional landmark stories and [four-way movement on the 8×8 grid](VISUAL-REVIEW.md#batch-07c-v4). [08a v3 · C, Bell Steps](VISUAL-REVIEW.md#batch-08a-v3) is approved for the Bellwater town entrance. Riverside Plaza remains Bellwater’s battlefield. [Market Lane](VISUAL-REVIEW.md#batch-08a-v5) is approved with corrected daylight and reserved for a future location. [A3 Weathered](VISUAL-REVIEW.md#batch-08b-v3) is approved as Mill Town’s entrance. [08g v1](visual/README.md#approved-town-daylight) sets the current lighting for all eight services and both Party crops. Use [08d v5](VISUAL-REVIEW.md#batch-08d-v5) for the merchants and trade flow and [08e v7](VISUAL-REVIEW.md#batch-08e-v7) for the artisans and Fusion decisions. Use [08f v1](VISUAL-REVIEW.md#batch-08f-v1) for the approved herbalists, portraits and personal Flaw decisions. The [shared roster](visual/README.md#shared-character-roster) now includes eight more approved designs. Use the seeded cast in place of fixed service NPCs. Follow the [location lighting standard](visual/README.md#location-lighting-and-palettes) for future work. Obtain explicit designer approval for every batch before integration. Restore and playtest one complete Journey, then refine builds and runs in Milestone 9 before full asset production in Milestone 10. Track decisions in the [review log](VISUAL-REVIEW.md#asset-rebuild-batches).

**DO NOT USE older assets from the milestones below.** Earlier milestones below are historical records. The 8.5 plan supersedes sandbox and wardrobe requirements.

## Codex Plan · Milestone 9 — Build and Run Refinement

**Goal.** Use the rebuilt Journey and playtest feedback to refine builds, encounters and progression before expanding the asset catalog.

- [x] Approve [situational encounters and Enemy intelligence](BUILD-REVIEW-07.md), [standard Enemy recipes](BUILD-REVIEW-08.md) and [starting character Builds](BUILD-REVIEW-09.md) for the next playtest. Keep higher-tier balancing and the full Rewards and Upgrades review separate.

- [x] Implement and test [Build Review 10](BUILD-REVIEW-10.md) locally. Check tier budgets, permanent Skills for either owner, alternative tactics, funded Tags, Improvement and Fusion choices, equipment and replay.
- [x] Designer approved the final Review 10 implementation for the next playtest. Improvement and Fusion offer three distinct Tags whenever legal, including costly options. All 5,417 sampled menus offered three choices. Higher-tier combat balancing remains separate.
- [x] The designer approved [Build Review 11](BUILD-REVIEW-11.md). Integrate the solo encounter budgets, persistent opponents and mandatory guardians with Reviews 07–10 for the 0.8.7 refinement playtest. Keep groups headless.
- [x] Complete [Build Review 12](BUILD-REVIEW-12.md) offline. Compare Heroic Boss openings under Health and Stamina progression, repeat opponent seeds, and check 480 two- and three-guardian branches with matched final fights. No playtest change.
- [x] Complete [Build Review 13](BUILD-REVIEW-13.md) offline. Trace opening Attacks and Defends, compare three progression choices across seven conditions and check earlier tiers. No playtest change.
- [x] Complete [Build Review 14](BUILD-REVIEW-14.md) offline. Correct the targeting credit in the study, replay 9,510 duels, check defense and offense together and test 240 Improvement menus. Withdraw the early Boss End Turn proposal.
- [x] Designer approved the [Review 14 implementation](BUILD-REVIEW-14.md#approved-follow-up) for the next playtest, including the Innate availability curve and exchange preview. Keep Innate eligible at every affordable BP, including on Independent Skills, and increase its likelihood by 150 BP. Keep ordinary AP, Initiative and the hidden encounter calculation.
- [x] Complete [Build Review 15](BUILD-REVIEW-15.md) offline. Replay 68 earned routes and compare 1,952 fight results including real Innate exchanges, Passive support, positioning and secondary Defends. Hold Fast and the playtest remain unchanged.
- [x] Designer approved the [Review 15 findings and comparison plan](BUILD-REVIEW-15.md#decision). Keep the Innate curve, Hold Fast, Initiative, AP and hidden power calculation unchanged.
- [x] Combat Preview 02 approved for 0.8.8 with the Review 14 rules. Integrate the grouped Battle Log, Reaction and result panels, enemy turn recap, mobile fullscreen and landscape behavior, and combat sprite facing. Default Confirm Each Result to on. Preserve unread results across save and resume. Record the settings and replay revision in the [Guide](GUIDE.md).
- [x] Complete [Build Review 16](BUILD-REVIEW-16.md) offline. Compare 1,032 matched Heroic Boss assignments, all eight replacements on 198 changed draws and 512 dungeon routes. Keep mandatory counts and tiers fixed. Check assignment scope on 9,216 layouts. No live change.
- [x] Complete [Build Review 16.5](BUILD-REVIEW-16.5.md) offline. Expand to 64 player and 64 standard Enemy archetypes in isolation. Check 5,120 fresh duels, 1,032 matched Heroic Boss draws and 512 routes. No live change.
- [x] Approve the 64/64 roster and complete [Build Review 17](BUILD-REVIEW-17.md) offline. Preserve all plans, verify both replay generators and replace exponential Multiremoval choices. Compare 992 matched routes, including two-fight stair budgets with the final guardian held fixed.
- [x] Review 17 decision for 0.8.12. Keep existing guardian budgets, tier weights and unrestricted first-turn AI. Release the approved 64/64 pools, Multiremoval fixes and save compatibility.
- [x] Complete [Build Review 18](BUILD-REVIEW-18.md) offline. Compare earned progression, Training priorities, power calculations and defensive choices on matched opponents. Existing guardian and scaling rules remain in place.
- [x] Complete [Build Review 19](BUILD-REVIEW-19.md) offline. Compare same-tier groups against solo encounters in 4,607 trials. The designer approved the same-tier eligibility table, including three-Foe thresholds at 137.5, 187.5, 237.5 and 287.5 BP. Recorded results retain their original test checkpoints. Groups remain offline. Guardian rules remain unchanged.
- [x] Complete [Build Review 20](BUILD-REVIEW-20.md) offline. Test the approved three-Foe midpoints, mixed groups, synergy, Downtime and placement across 2,285 combat trials and 3,328 dungeon layouts. Keep all mandatory guardian rules and live encounters unchanged.
- [x] Designer approved the [Review 20 group rules](BUILD-REVIEW-20.md). Preserve solo Bosses and mandatory guardians, natural synergy, the optional placement rates, the three-scene limit and a single payout per victory.
- [x] Complete [Build Review 21](BUILD-REVIEW-21.md) offline. Check the approach roster, crowded Zones, targeting, Reactions and results across all seven themes, keyboard, pointer and emulated touch.
- [x] Designer approved the Review 21 group count, roster, targeting, Reactions and results.
- [x] Complete [Build Review 22](BUILD-REVIEW-22.md) offline. All 64 player plans, 64 standard Enemy plans in all 12 packages and eight situational roles gained active alternatives. Verified 133,376 paired draws, 5,496 paired combats and existing Journey replay. Designer approved the expanded variations for new Journeys.
- [x] Integrate the approved group rules, interface and Review 22 variations into playable Journeys for 0.8.13. Test victory, defeat, fleeing, a single payout, replay and compatibility with existing solo saves.
- [x] [Audit strategic diversity](BUILD-REVIEW-23.md) through earned progression across all 64 starting plans. Keep player access to multiple targets, resource use and later difficulty open for review.
- [x] Complete the offline [Build Review 24](BUILD-REVIEW-24.md) comparison of earned targeting, equipment, Independent support and Enemy behavior. Review 25 supersedes the targeting proposal for Tag Rewards and Upgrades.
- [x] Replace the proposed broad earned high-tier balance study with the designer-approved mechanical scope in Review 27. Leave campaign difficulty to player feedback.
- [x] Test the [eight-region overworld target](GENERATION.md#overworld-size-target) in [Review 29](BUILD-REVIEW-29.md) across matched seeds, actual travel, replacements, capacity, budget locks and mobile emulation.
- [ ] Confirm the revised routes, dimensions, entrance pacing and physical phone performance before full regional production.
- [x] Compare full runs and matched seeds across builds, regions and routes in [Build Review 43](BUILD-REVIEW-43.md). Review BP allocation, Independent Skill tradeoffs, synergies, encounter difficulty, Wealth, rewards, evolution and progression pacing.
- [ ] Fix invalid content, record simulations and human playtests, and seek approval for material design changes. Preserve MUTTS rulings. Publish and verify the refinement playtest on main and Pages. Review the results before Milestone 10.

## Codex Plan · Milestone 10 — Full Asset Production

**Goal.** Complete the first setting’s [asset minimums](ASSETS.md#approved-minimums) after review of the Milestone 9 refinement playtest. Production batch numbers are separate from milestone numbers.

- [ ] Reconcile accepted files, forms and remaining work by region. Carry the 72 shared character bases forward once. Count additional drawn appearances separately. Recolors are optional and never count toward production minimums. Keep appearance independent of mechanics.
- [ ] Complete the remaining character designs in the [shared roster](ASSETS.md#players-and-npcs) and 768 creature bases across the 256 shared, 256 Enemy-only and 256 Independent-only pools. Carry forward the 24 approved bases and five drawn variants. Record assignments, variants, portraits, and gaps.
- [ ] Complete 32 tilesets, 32 location backgrounds, 48 battlefields, landmarks, props, controls, effects, music and sound. Verify the full minimums and regional variety.
- [ ] For each batch, check native artwork, isolated scenes and final files. Record the designer’s approval of exact revisions before integration. Test approved work on desktop and landscape phones, in crowded scenes and offline.
- [ ] Verify the full catalog in playable Journeys, including accessibility, memory, loading, saves and offline updates. Publish verified playtests on main and Pages. Recheck earlier tuning where new content changes play. Review the complete catalog before Milestone 11.

## Codex Plan · Milestone 11 — First Setting Release

- [ ] Sign off on remaining content, rules coverage, accessibility, performance and audio. Finalize versioned saves and migration policy with the engine.
- [ ] Verify a fresh install, full Journey, Death and Consequence, import, export, offline resume and safe updates on desktop and mobile. Release on main and Pages after review. Verify the live build. Plan later settings separately.

## Codex Plan · Milestone 4.5

- [x] Compare both starting generators and record the [build findings](#milestone-45-build-review).
- [x] Integrate the reviewed 16×16 icon direction, Twin Flames launcher, three window palettes and battle scenery.
- [x] Review source shapes, rendered combat and offline assets. Record changes in the [visual review](VISUAL-REVIEW.md).
- [x] Convert the existing art for the 0.4.16 native canvas review, verify the approved 16×16 icons and two-wing stance, and prepare mock-ups by asset type.
- [x] Record the [headshot standard](ASSETS.md#headshot-standard) and prepare a separate clarity pass for the flagged art.
- [x] Establish the [512×288 landscape layout, right side panel and 64×64 logical battle slot](ASSETS.md#native-pixel-canvases).
- [x] Use double-density 128×128 frames and the original Bellwater poses. Build the Field Journal panel and clickable Skill names for the Pages playtest.
- [x] Reviewed through 0.4.19. The designer authorized Milestone 5.

## Codex Plan · Milestone 5

Deliver reproducible group encounters through the full combat driver. Keep the duel as a regression case.

- [x] Build seeded groups, Elite and Boss encounters and mechanical Combat Objectives. Verify funding, targeting, Initiative and legal AI.
- [x] Expose deployment, Skills, player Reactions, Critical choices, movement, Independent Skills, Defeat and the Battle Log on desktop and phone. Support local replay and offline use.
- [x] Review the Bellwater creature pilot in three passes. Compare the courier, gryphon, scarab, fox, root spirit, bell golem, teapot and owl with the existing cast. Keep art independent of rolls. Respect the new art review before publication.
- [x] Simulate matched groups and starter choices. Record issues and remaining coverage without setting balance policy.
- [x] Check the production build, original duel, touch input, saved decisions and offline resume in Chromium.
- **Publication gate.** Push to main, verify the Pages deployment and replay the live build online and offline. Record the published commit and live result in the Codex goal report. Linked encounters remain in Milestone 6.

### Milestone 5 playtest findings

Run `node scripts/encounters.mjs 40` for seeds 1–40, three builds per seed, using the playable command list. The policy prioritizes the Beacon, reacts to a nonnegative incoming roll when possible, tries Recover above 55% Damage, takes the first available Attack against an Enemy and otherwise approaches. It always accepts a Flaw on Defeat. Each cell below counts fights out of 120. No creation budgets or combat rules were adjusted.

| Encounter | All Enemies defeated | Objective completed | PC Defeated | No normal Action menu before Defeat |
| --- | ---: | ---: | ---: | ---: |
| Skirmish | 70 | — | 50 | 0 |
| Patrol | 2 | — | 118 | 7 |
| Elite | 14 | — | 106 | 12 |
| Boss | 3 | — | 117 | 30 |
| Beacon | 0 | 100 | 20 | 3 |
| Watch | 2 | 5 | 113 | 4 |

These counts flag opening pressure, especially against a Boss. A character can still have Reactions before their first Action menu. Across Patrols, 42 fights included a Recover attempt and only two included a basic move by the player. Eight parties had Independent Skills and the policy commanded one in three of those fights. This sample cannot establish the value of extra bodies or healing. Try seeds 3 and 133 manually, then compare again with run progression before tuning in Milestone 9. The Beacon costs, Watch deadline and group mixes are playtest scenarios.

Boss seed 133 exposed a missing Bane reference for a generated Independent Flaw. Use the actual external Bane names during compilation. The regression suite covers this seed across all six scenarios and both ends of the 32-bit seed range.

## Codex Plan · Milestone 6

Carry one character through a seeded sequence of solo encounters, with explicit town visits and lasting consequences. Preserve the duel and group comparisons.

- [x] Connect party state, single-Enemy battles, marks and Death or Consequence. Keep Damage until appropriate recovery.
- [x] Offer Wealth, Tags and rare Skills. Implement shops, equipment, unrestricted Rest, Training, Upgrades, fusion, expensive Flaw removal, Objectives and optional evolution.
- [x] Review the new town and inventory prototypes in three passes and send for designer review. Verify input, saves and offline play through actual linked encounters.
- [x] Check linked runs, regressions and the production build.
- **Publication gate.** Push the playtest to main, verify Actions and Pages, and report the published commit and live result in the Codex goal report. Stop before Milestone 7.

### Milestone 6 playtest findings

[Journey](GUIDE.md#journey) keeps its own replay. Capture a backup before replacing a run. The town and inventory prototypes await designer feedback. Reserve final balance decisions for Milestone 9.

`node scripts/journeys.mjs 12 12` follows seeds 0–11 for 12 linked encounters each. It accepts Flaws, alternates road and town, chooses the first Upgrade, and replays each history to compare the final state. This deliberately simple policy won 54 of 144 encounters, including 35 of 36 Beacons, 9 of 36 Watches, 8 of 54 Skirmishes, 2 of 14 Elites and 0 of 4 Bosses. The policy usually deploys at the Beacon and spends both AP immediately. That makes the Beacon a much easier source of Wealth than fighting in this sample. Compare human play before changing the Objective or prices.

## Codex Plan · Milestone 7

Deliver the Flooded Belfry from Bellwater. Leave the overworld for Milestone 8.

- [x] Generate seeded connected floors and validate paths, locks, secrets and return routes.
- [x] Implement four-direction movement, camera, collision, pause, touch and progressive mapping.
- [x] Author and review a 64-cell dungeon kit plus 24 alternates, a walker and matching stage.
- [x] Integrate visible Enemy behavior, scouting, solo combat and Environmental Zones.
- [x] Add treasure, merchants, shortcuts and varied Objectives.
- [x] Preserve the dungeon across visits (superseded by 7.5), resolve earnings, record the Bestiary. Other collections were retired during 09d.
- [x] Test replay, offline transitions, desktop and mobile.
- [x] 0.7.1 · Remove achievement and victory requirements from all content and cosmetics. Check a fresh profile and confirm records persist.
- **Publication gate.** Publish to main and verify the Actions build, Pages and offline replay. Report the deployed commit in the goal result. Stop before Milestone 8.

[Playtest routes](GUIDE.md#flooded-belfry) cover the earlier dungeon pilot. Historical checks covered 256 dungeons, 512 floors and 4,542 rooms. Those floors allowed dry access to each room. The designer subsequently required every blocked path to open a previously inaccessible location. [Batch 09a v3](VISUAL-REVIEW.md#batch-09a-v3) demonstrates the change on one review floor. Apply the [generation rule](GENERATION.md) across seeds in the playable rebuild and replace the old dry-access expectation. Reserve payout and difficulty tuning for Milestone 9.

## Codex Plan · Milestone 7.5

- [x] Pin published SRD 35 and check the chapter and Tag changes.
- [x] Separate recovery from one round of Training and Improvement after a successful dungeon return.
- [x] Reset the dungeon on departure. Protect the entrance and share three Downtime Scenes across all floors, with individual activities, Critical marks and scene-end Regenerate.
- [x] Price varied equipment and resale by BP and charge five times Training per Fusion pair.
- [x] Simulate consecutive visits and verify replay, offline recovery, Training and a fresh visit.
- **Publication gate.** Run the regression suites, push to main and verify Pages online and offline. Record the deployed commit in the goal report. Stop before Milestone 8.

### [SRD 33 to 35 review](https://github.com/Chad-Bearsmith/MUTTS-Companion/compare/7db8e63495efafc6c5b2bfd81c9679eb4d54daff...20940721ed334145e467c201f1e524a335205665)

Updated Skill Advancement, Scenes & Downtime and Wealth & Rewards in the offline reference. Universal Skills share their Training cost and Improvement opportunity. Passive Skills only mark through Training. Hinder and Boost Function bindings exclude Passive. Extended Downtime and Endeavors have been removed upstream. See the [Crawl rulings](../AGENTS.md#designer-decisions-for-crawl) for dungeon-specific timing and recovery.

### Milestone 7.5 playtest findings

`node scripts/journeys.mjs 12 12 belfry` replays 12 Journeys with 12 visits each. The policy fights the first Enemy on every visit and follows the shortest available paths to the required sites after victory. It cleared 44 of 144 visits and accepted Consequences on 100. It entered 26 Downtime Scenes and chose a Recovery Skill 15 times. It banked 1,760¤, spent 310¤ on Passive Training and 1,230¤ on 18 tonic purchases. The 12 parties ended with 1,420¤ combined including starting funds. This policy skips optional loot. Compare it with players who avoid combat or explore for treasure before tuning difficulty or prices in Milestone 9.

## Codex Plan · Milestone 8

Goal · Play a complete Bellwater region on a fresh Journey with no unlock requirements.

- [x] Connect two walkable towns, wilderness, landmarks, visible encounters and both dungeons. Verify route reachability and safe returns across seeds.
- [x] Integrate local services, eight residents, the second dungeon kit, four location scenes and the sixth battle stage.
- [x] Test two player silhouettes and four editable presets across all views, independent of builds and rolls.
- [x] Inspect native artwork, desktop, phone and crowded gameplay. Verify replay, transfers between devices, the release build and offline play.
- **Publication gate.** Push to main, verify Actions and Pages online and offline, record the commit in the goal result and stop for review before Milestone 9.

[Seed 3](GUIDE.md#windmill-hills) connects Bellwater to Cloverhill. Headless checks covered 256 regional seeds with both crossings, every stop and both town maps reachable. A second pass on seeds 0–127 walked to each town, retreated from both dungeons, then cleared the Kiln without fighting. All 256 retreats skipped Training and all 128 clears offered it and replayed identically. The pilot uses four one-time, optional wilderness encounters per Journey. Repeatable fights remain available through Depart. Landmark records carry no mechanical benefits. Review the incentive to explore, the value of direct shortcuts, the two-town loop and the [art prototypes](VISUAL-REVIEW.md#milestone-8--windmill-hills) before expanding the setting.

## Proposed milestones

| Milestone | Playable result | Decision point |
| --- | --- | --- |
| 1 · Combat sandbox | Playable. Fight across five Combat Zones, react, resolve Defeat and replay a seed offline. | Preserve the approved duel rulings below. |
| 2 · Independent Skills | Playable. Command multiple Independents and choose a legal AP payer. | First grant [Autonomous N] AP at the beginning of the owner’s first turn after deployment. |
| 3 · Procedural builds | First slice playable. [Roll Builds](GUIDE.md#roll-builds) composes and validates three parties against one seeded Foe. | Treat draft sizes, purchase patterns and encounter difficulty as provisional. |
| 3.5 · Visual identity and UI/UX | Classic 2D direction approved. Playtest the new Bellwater scene, command window and crowded zones on desktop and phone. | Review the [presentation findings](VISUAL-REVIEW.md) and test touch comfort and combat feedback before adding more controls. |
| 4 · MUTTS rules | Implement and test the full pinned SRD, including Tags, Banes and Boons. Keep Bellwater playable during integration. | Test, fix and review what fits Crawl. Get approval before excluding rules or changing them. Then reassess the UI and generated builds. |
| 4.5 · Battle presentation and build review | [Bellwater production sample](VISUAL-REVIEW.md) with steady stances, formations, cosmetic variants and legible party commands. | Review the visual mock-up with the designer before implementing new designs. Verify a small cast in play before commissioning hundreds of creatures. Compare both starting generators. |
| 5 · Procedural encounters | Face varied enemy groups, bosses and objectives. The same monster art can present different tactics. | Compare party options and identify missing mechanics. Record balance observations for later. |
| 6 · Progression and evolution | Carry a build through linked fights, improve Skills and earn random rewards. Rare rewards can grant monsters as [Independent] Skills. | Playtest Bellwater recovery, fusion losses, evolution previews and the cost of overcoming Flaws. |
| 7 · Dungeon runs | Choose routes through hazards, encounters and rewards. Save, resume and finish an expedition. | Review physical exits, persistent floors and the Bestiary. Test reward pacing and recovery over a run. |
| 8 · Fantasy world | Playable regional pilot. Explore Windmill Hills, visit two settlements and two dungeons, read optional landmark stories and customize Rowan independently of Skills. | Review the first setting’s scope, noncombat play and the role of meta-progression. |
| 8.5 · One Journey | Headless Journey data and landscape layout checks. Keep gameplay and assets out of the build. | Preserve the previous Pages playtest. |
| Asset rebuild | Check asset coverage, then restore a complete Journey with approved assets. | Playtest the rebuilt game and [review every batch](ASSET-REBUILD.md) before integration. |
| 9 · Build and run refinement | Replay complete expeditions with different builds and viable routes. | Review BP allocation, Independent Skill tradeoffs, synergy, encounter difficulty, reward frequency and progression pacing together. |
| 10 · Full asset production | Complete the first setting’s catalog and regional coverage. | Verify every approved batch in play. Count original bases separately from additional drawn forms. |
| 11 · First setting release | Play from a fresh install through a complete run on desktop and mobile, including offline play and updates. | Verify coverage, saves, accessibility, performance, art and audio. Review remaining gaps before release. |

## When to refine

- **Every milestone.** Fix incorrect rules, invalid generation, stalls, broken saves and unclear controls immediately. Add original art and feedback alongside each playable feature. Verify each new mechanic through headless tests and actual play before generation can use it.
- **As each system becomes playable.** Decide only what its next playable slice requires. Seek designer approval for substantial gameplay choices. Keep reversible defaults provisional. Extend the registry throughout development, including exploration and advancement rules when their systems arrive.
- **Before adopting tuning decisions.** Check that the mechanics capable of changing the decision are implemented and tested. For party spending, that includes meaningful Restrictions, alternatives to direct Damage, Independent interactions and ways to acquire or evolve Skills. Compare matched opponents across seeds, different encounters and complete runs with human playtests and simulations. Defer a decision if a relevant gap remains. Keep the full inventory in scope.
- **After coverage changes.** Recheck affected decisions and saved seeds. Tune Crawl’s generation and encounter choices within the published rules. Changes to MUTTS itself require designer approval.

### Starting builds

The [Skill & Build Design Guide](BUILD-DESIGN.md) governs generated player, Enemy and Independent Builds. Require a practical Damage plan, survival, purposeful support and reachable synergies across the whole Build. A second Attack must change the decision both mechanically and thematically. Earlier draft shapes and all-range filters are superseded. Preserve the approved creation budgets and existing Journey seeds.

### Milestone 4.5 build review

**Historical results for the earlier recipes.** These frequencies and purchase patterns set no requirements for future Builds.

Seeds 1–1,000 produced the following counts. Reproduce with `generateBuild(seed)` in `src/rules/build.ts` and `validateBuilds(generate(seed, choice))` for each Bellwater choice in `src/generation.ts`.

| Starter | No Independent Skills | One | Two | Three |
| --- | ---: | ---: | ---: | ---: |
| Headless | 964 | 36 | 0 | 0 |
| Bellwater, all three drafts | 2,731 | 262 | 7 | 0 |

All sampled starts passed the purchase, Damage and Defend checks. Headless starts included 309 named Boon costs with a source in the same build. In 100 starts, passive Regenerate appeared with Recover. They differ in timing and AP use, but Bellwater deliberately excludes this overlap. Headless builds also replace Cloud Step whenever an Independent Skill appears. Both patterns narrow the choices.

Use seed 133, first Bellwater draft, to inspect two Independent Skills with two attacks, Defend and one other purchase. Keep six equal purchases and each Independent's separate funding intact. At Milestone 5, compare how often the extra body, movement and active healing matter against groups. Review overlapping sustain and the one-versus-three draws before unifying starter selection. Run effectiveness remains untested by these construction checks. Leave odds and final tuning open for Milestone 9.

## First setting · Kitchen-sink JRPG fantasy

Use the [procedural generation and naming rules](GENERATION.md) for builds, encounters, rewards and world design. Validate each layer as it becomes playable. Follow the [approved asset plan](ASSETS.md) for milestone batches, the fixed player model catalog and the 768 creature bases split equally across shared, Enemy-only and Independent Skill-only designs.

Give each place a familiar purpose and a strange way of fulfilling it. A town hires lantern frogs as streetlights. A railway runs on bottled thunderstorms. Leave room for quiet discoveries and real danger alongside the absurdity.

Let evolution surprise the player. One lantern frog might grow into a walking lighthouse, another into a tiny glass moon orbited by moths. Treat these as visual ideas. The same form can support different builds, and every mechanical change must follow approved MUTTS rules.

Keep names, descriptions, encounter themes, art and sound references together in a small fantasy content catalog. Keep Tag execution, BP validation and procedural composition shared. Record the setting ID and content revision in saves and replays. Finish this setting before adding others or a selection screen.

## Rules and upstream reuse

Use the [pinned baseline and update procedure](../AGENTS.md). Companion and Foundry already use TypeScript, Vite and Node tests. Their private workspace packages include sheet editing, manual adjudication and platform dependencies. Keep Crawl in one project.

| Upstream evidence | First use in Crawl |
| --- | --- |
| `packages/data/index.ts`, `packages/data/tags/*.json` and `packages/data/releases/srd.json` | Snapshot published definitions with IDs, costs, parameters and rules text. Apply the release edits and deletions used by `publishedCore`. The base manifest alone reports an older version. |
| `packages/core/src/library/build-cost.ts`, `packages/core/src/library/skill-totals.ts`, `packages/core/src/domain/play.ts` and `packages/core/tests/skill-totals.test.ts` | Verify pricing, thresholds and Defeated state against the SRD and R03/R09/R14. Reject unresolved costs or approvals. |
| `apps/foundry/src/dice.ts` and `apps/foundry/tests/dice.test.ts` | Check digit reversal, signed Initiative, Criticals and Stamina AP boundaries. Handle consequences such as next-roll Disadvantage in the combat engine. |
| `apps/companion/src/app/CombatRow.tsx` and `apps/companion/tests/browser/shared-combat.spec.ts` | Use threshold visibility and paid Skill scenarios as browser test references. Crawl must resolve changes without a human tracker. |

The owner approved reuse of relevant upstream software, data and tests. Check each imported definition against its chapter and confirmed rulings.

### [SRD 28 to 33 review](https://github.com/Chad-Bearsmith/MUTTS-Companion/compare/f69a632087454d4634f606f76ff2cc032eef2734...7db8e63495efafc6c5b2bfd81c9679eb4d54daff)

The three duel examples retain their costs and Skill Totals. Test payment and resolution now. Test recovery when combat can continue after Defeat.

- **Skill Costs.** Check all costs before rolling, even if a Critical might waive them. Determine Critical effects, then immediately pay the applicable costs on success or failure unless specified otherwise. See Foundry’s `src/payment.js` and `tests/combat-payment.test.mjs`.
- **Resolution.** Already rolled Skills still resolve if their initiator becomes Defeated or leaves combat. Clear unresolved Skills and effects at combat or scene end.
- **Recovery.** Recovery through zero Damage Value requires a positive Defeat Threshold and no recovery lock. Resuming a turn allows a Stamina roll for AP only if one has not already occurred that turn.
- **Generation.** Reject contradictory Restrictions and contradictory Flaw activation conditions. Verify the revised delayed effects, environmental adjustments, Training and Tag rewards before enabling them.

## Combat sandbox reference

1. **Validate the content.** Start with Health, Stamina and three 100 Build Point (BP) examples from the SRD. Register their Function, Effect, Damage, Range, Trigger, Opposition and Restriction Tags. Check required combinations, incompatibilities, costs, budgets and resulting Skill Totals. A supported Tag needs legal targets, timing, resolution and interaction tests. Reject unsupported combinations even when individual Tags are supported.
2. **Resolve combat headlessly.** Given state, a command and seeded randomness, return the new state, ordered events and any pending choice. Run Initiative, the Deployment Round and numbered rounds starting at Round 1. Enforce movement, Stamina rolls, AP spending and end-of-turn retention. Lock eligible targets at declaration. Resolve D100 rolls, Advantage/Disadvantage, Critical choices, opposition and Final Degrees of Success. Apply Damage Value, Defeat Threshold, recovery and Enemy removal. Track Improvement marks separately from sandbox resets.
3. **Make choices playable.** Offer eligible Reactions at trigger creation and immediately after resolution. Track one use per Skill per event, prevent self-triggering, respect last-in-first-out order across sources and never revise a resolved effect retroactively. Let the player react or pass without a timer. Use the same legal commands for a foe that can deploy, approach, attack, reserve AP and react. Record the seed, versions and choices for replay.

Use these fixtures to test generic composition. No action handler should depend on the Skill's name.

| SRD example | Tags | Skill Total at 100 BP |
| --- | --- | --- |
| Strike | `[Action] [Attack] [Bludgeoning] [0]` | 70 |
| Fire Bolt | `[Action] [Attack] [Fire] [0] [1] [2]` | 60 |
| Defend | `[Reaction] [On Attack] [Defend] [Reactive] [Self Only]` | 80 |

### Art and controls

Use the [official native sprite standard](visual/README.md). Distribute Rowan, Enemies and Independent Skills throughout the five full-height Combat Zones. Keep positions within each span purely visual. Give the player a way to inspect every occupant, even when sprites are small. Pair original bell tones and reed sounds with visible outcomes. Keep cosmetic variants independent of builds.

Show AP, Damage Value, turn and valid targets first. Reveal roll arithmetic, Tag text and disabled-action reasons on demand. Keep commands reachable in the right side panel on landscape phones. Use labels and shapes alongside color.

### Completion criteria

- One player and one foe can finish and restart the duel using touch, mouse or keyboard. Playwright covers deployment, moving, an out-of-range attempt, an attack, reacting and passing. Inspect screenshots and play through at phone and desktop sizes.
- Match all three fixtures. Rebuild Fire Bolt without `[1]` at 100 BP and verify a Skill Total of 65 with targets at distances 0 and 2 only. Verify a successful zero result, failed opposition, Critical consequences, AP retention, both Reaction windows, terminal Defeat choices and Enemy removal. Unsupported builds and illegal commands fail without spending AP or advancing randomness.
- Test unspecified Critical Failures with 2, 1 and 0 AP remaining after the Skill cost. Expect 1 AP, 0 AP and next-roll Disadvantage respectively. Losing the last AP must never also trigger Disadvantage. Verify that a specified Critical Failure consequence takes precedence.
- Verify that only a remaining Initiative tie consumes a seeded draw and a late Defend leaves the resolved event unchanged. Record a player Defeat once on entering the condition, without repeating the consequence each turn.
- Replay identical commands under the same seed and versions to identical events and state. Run at least 100 seeded AI duels. Investigate illegal choices, stalls and repeated states. A simulation timeout reports a failing seed and trace, never an in-game outcome.
- The production build loads under `/MUTTS-Crawl/` and replays the cached duel offline. Report browser coverage and remaining limits.

## Technical delivery

Use TypeScript and Vite with Phaser for the animated world and React for accessible controls and rules panels. Both consume engine events. Neither owns combat state. Keep mechanical and cosmetic randomness separate. Use Node's test runner for rules and simulations.

Pin Node and dependencies, commit the lockfile and run `npm ci`, type checks, tests, build and Playwright in GitHub Actions. On every verified playtest push to main deploy only production `dist/` to Pages. Align Vite base, manifest start URL, icons and service worker scope with the repository subpath. Test installation, offline reload and asset paths.

**Save menus for the playable rebuild.** Continue opens a list of resumable Journeys and lets the player choose which to load. Manage Saves offers only Export, Import and Delete. Keep these actions out of Settings. Autosave each Journey independently. Use stable record identities so characters with the same name remain distinct. Prefer right-side submenus. Keep the approved title screen layout.

Until the engine is finalized, test current saves and retire incompatible revisions without migrations. Revisit backwards compatibility at that point. Extend the existing versioned IndexedDB duel saves to cover full runs, including pending decisions. Validate imports, allow export, reject incompatible imports and start fresh on retired local save revisions. Stage new caches separately. Offer activation after a safe save, with recovery tests for interrupted upgrades.

## Designer decisions and open proposals

The [designer decisions](../AGENTS.md#designer-decisions-for-crawl) settle Initiative ties, GM Critical Failures and late Defend declarations. Explain the timing of Defend before the player passes. Other eligible Reactions can still matter after resolution.

**Death or Consequence is approved.** Whenever the player character becomes Defeated, pause for one decision regardless of how much Damage caused the Defeat. Show the exact consequence and its mechanical effects before the player chooses.

- **Death** ends the character's run after confirmation.
- **Consequence** keeps the character and applies the displayed consequence once. Start with a seeded random Flaw suited to the encounter. Save the pending offer so reloading preserves the same choice.

Follow the pinned SRD, *Death & Consequences → Gaining Flaws*. Validate the Flaw's Tags and Static Magnitude under normal creation rules. A Flaw gained during play grants **no additional BP**. Gaining a Flaw does not clear Defeated. The designer chose to end the sandbox duel and show the surviving build. No automatic rematch or recovery occurs. Journey returns survivors to town for a separate Rest. Rattled targets an Action or Reaction, with Hinder Initiative available if neither exists.

**Milestone 2 · Independent Skills.** Builds can contain multiple Independent Skills. Each tracks its own Skill purchases, targeting, Damage, recovery and Reactions. Test shared AP, optional [Autonomous N], [Anchored] movement and a [Stationary], [Self-Directed] [Summon] with the [playtest seeds](GUIDE.md#independent-skills).

**Autonomous timing is approved.** Deployment grants no AP. The first grant occurs at the beginning of the owner’s first turn after deployment.

**Rest is approved.** Towns fully restore the party. Dungeons allow three Downtime Scenes, with Rest and Recovery Skills. Crawl omits Intervals and Fatigue entirely. Both settlements in Windmill Hills offer Rest.

**Journey generation and regeneration are approved.** Follow the [event rules](GENERATION.md#journey-generation-and-regeneration) for persistent geography, fresh dungeon visits, Enemy replacement, new entrances and harder encounters. Only the Bestiary persists as an optional collection. Landmarks have no visit state. Review map size, Expedition length, shop prices and reward frequency through play.
