# Build Review 31e · Environmental Zone combat

**Combat study approved with the centered 31f v2 EZ marker.** The drawings are retired. The interactive review now uses [31f lettering](VISUAL-REVIEW.md#build-review-31f--environmental-zone-lettering). The 31d catalogue, dungeon themes and lower encounter rates are approved. This review uses the combat engine, menus, timing and Battle Log with deliberately selected test encounters. See [0.8.19 release checks](ENVIRONMENTAL-ZONES.md#release-checks--0819) for the subsequent integration.

## Try the review

Open the downloaded HTML in a browser in landscape. Scroll below the game to switch encounters, layouts or timing. Restart returns to the same seed. The review runs locally without audio, saving or access to a Journey.

1. **Signal Drum.** Select the marker under II or IV. Close to keep the current target. Open it again, choose **Target Signal Drum**, then **Use**. The two columns share one choice. Remove Boost Attack and inspect IV after the result. Boost Defend remains. You can also select the source once from the target list.
2. **Answering Bronze.** Remove Boost Reaction. The last effect disappearing clears the marker, the inspection button and the roster entry.
3. **Delayed choice.** Use Aftertone, then choose **Hold · Choose Targets & Removals Later**. From **Move** choose the Release entry for the source. The old roll and cost stand. A locked source that has already disappeared cannot redirect the Skill.
4. **Enemy example.** In the group fight at seed 311244 the Cinder Bellcat reduces Haul Chain’s Hinder Defend from 10 to 9 to 3. Inspect between results. Boost Action stays at 10. The review replays player choices up to the first removal. The Enemy selects its own actions and effects.
5. **Group encounter.** Inspect a source during a Reaction, then close it. The prompt, roll and target remain. Use **Deployment** to inspect a position before committing. Check **Clear ground** for the empty state.

The same marker appears in each affected column. Matching letters alone do not establish that two columns share a source. Inspect it to see the exact cause, column coverage, Banes, Boons, Magnitudes, timing and [Interactable] status. Every mark opens details. Only a legal choice can target the source.

## What changed

- A source is one neutral recipient even when only its farthest column is in range. A shared source never takes a combatant slot. An occupant’s protected copy never enters its personal removal list.
- Flexible Remove permits an empty choice. Named Remove takes its match automatically. Multiremoval, area selection, Automatic and delayed decisions follow the same selection rules as personal effects. The Battle Log records the source change once.
- The decision code retains Crawl’s current eligibility rule. All Effect and Opposition Tags must be Remove variants. A mixed Attack with Remove cannot attack the terrain. A missing match still permits a legal use.
- Enemies evaluate their own usable rolls, range, strongest modifiers, personal resistance, missing health, turn-start effects, attached and detached Independents, and AP. They estimate common opposing actions from public information. They compare the change across current occupants on both sides. They cannot read a future die. This is a heuristic, without prediction of future Reactions or movement.
- The first pass spent three AP on Inverted Rune at seed 311114. The revised Enemy checks whether a step would open a better legal attack. It now moves once and uses Fire Spit twice. A one-AP finishing opportunity remains available. Existing clear and Mist encounters retain their earlier decisions for replay.

## Results

### Ordinary fights

Each pair uses a fresh character, the same Enemy and initial dice stream, once with the source and once on clear ground. The sample consists of sites that already drew terrain. These numbers do not measure how often ordinary exploration draws a Zone.

| Observation | Random sample | All pairs including extra coverage |
| --- | ---: | ---: |
| Matched pairs | 1,203 | 1,570 |
| Different first Enemy deployment | 283 | 361 |
| Different sequence of ordinary moves on either side | 125 | 199 |
| Changed a chosen roll or measured effect | 642 | 770 |
| Different winner | 58 | 89 |
| Player wins with terrain | 807 | 1,053 |
| Player wins on clear ground | 813 | 1,058 |
| Longest fight with terrain, rounds | 20 | 20 |

Player wins in the random sample were 67.1% with terrain and 67.6% on clear ground. The 59 required fights yielded 41 and 40 wins respectively. That subset is too small for tuning individual guardians. In the previous sample, 69 fights saw a scheduled environmental pulse. With the revised decisions this fell to 33. Movement and avoidance can matter without a pulse ever firing.

### Access to Remove

The earlier access audit found no eligible free-standing Remove in 12,288 generated starting Builds, 3,072 shelves or 4,096 Enemies. No distribution changes were made here. For controlled tests, **Unweave** is a 100 BP, four-charge, transferable tool with [Action] [Remove] [Any] and [No Improvement]. **Aftertone** is a separate test Skill with [Delay]. Neither is added to normal rewards, stock or starting Builds.

We ran 372 additional encounters across all 31 targetable layouts, including 93 Patrols, with the tool available to each Enemy. Three environmental uses in two fights changed a source. There were 28 uses on combatants. The longest encounter lasted 35 rounds. Adding equipment changes budgets, so the controlled sample measures decisions only. The outcome supports keeping disruption optional. An occasional tool that also works on combatants is a better first access point than requiring every Build to carry Remove.

### Verification

- TypeScript and the production build passed. All 352 Node tests and 81 browser tests passed, including 14 new focused combat checks. Vite reported the existing large JavaScript bundle warning. The production entry does not load the proposed icons or the review catalogue.

- The combat menu checked 91 layouts across 34 designs and one clear field. All 13 [Interactable] designs appeared exactly once per legal layout. All 31 targetable layouts supported skipping and 49 individual effect choices were exercised. All 60 inspection-only layouts stayed out of the target list.
- The browser checked every layout, all seven battlefield palettes, both shared-source buttons, roster selection, canceling, partial and complete removal, Battle Log entries, inspection during Deployment and Reactions, held release and successive Enemy results. Desktop checks covered 960×540 and 1920×1080. Landscape touch used 844×390 CSS pixels at device scale 3, rendering a 1920×1080 frame. Crowd geometry was checked for one to eight occupants in every column.
- Encounter replay reconstructed the same source state and log from the same setup and decisions. The review does not serialize a generated Expedition. At review time the outstanding work included site-bound terrain, drainage, compatible opponent selection including Steam Crab, and Journey save verification.

## Reproduction

Use Node 24 with the repository dependencies. The matched study uses the site census from the [31d guide](ENVIRONMENTAL-ZONES.md). The commands below write only review artifacts and test results.

~~~sh
node --test --test-isolation=none tests/review31.test.ts
node scripts/zone-study/review/matrix.mjs
node scripts/zone-study/review/armed.mjs
node scripts/zone-study/review/pack.mjs
node scripts/zone-study/review/browser.mjs
for i in 0 1 2 3
do
  node scripts/zone-study/themes/fights.mjs "$i" --31e
done
node scripts/zone-study/themes/fights.mjs check --31e
~~~

Rules adapted from Chad Bearsmith’s MUTTS *Environmental Effects*, *Banes & Boons* and *Selections* under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [provenance](../SOURCES.md).
