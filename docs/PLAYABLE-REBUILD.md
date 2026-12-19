# Playable Rebuild · Codex Plan

Deliver one complete playable Journey through the 60×38 Windmill Hills pilot using [the verified masters](ASSET-COVERAGE.md). This release follows the data-only 8.5 milestone. Larger regions, balance and full catalog production remain separate milestones.

- [x] 1. Generate and render the world and both dungeons. See [Phase 1](PLAYABLE-PHASE-1.md).
- [x] 2. Connect The Crossing, 72 models, rolled builds, separate saves, Settings and Bestiary.
- [x] 3. Connect Party, town services, dungeon decisions and progression.
- [x] 4. Connect combat, formation, Reaction, outcomes, rewards and return.
- [x] 5. Connect nine approved music cues, six Pulse effects, installation, caching and updates.
- [x] 6. Verify the complete loop with replay, browser, movement and rules tests.
- [x] 7. Record [Playable Review 01](VISUAL-REVIEW.md#playable-review-01), including the revised Bestiary.
- [x] 8. Publish the reviewed release to main and GitHub Pages and compare the live game with the packaged build.

## Release checks

- The 256-seed route sweep covered 768 overworld states, 1,562 floors and 44,202 sites.
- Twelve seeded Journeys replayed 48 field encounters. Another twelve replayed 144 dungeon visits, 28 clears, 37 Downtime Scenes and 55 Evolutions. The simple policy took Consequences in all 17 Guardian encounters. Recheck with player tactics before balancing.
- Chromium exercised both Belfry lighting variants, the Kiln, blocked treasure, a completed objective, a saved lift and Training. The lift check waits for the saved status before reloading. Checkpoints used real Journey commands, with no test routes in the game.
- The desktop run verified an offline encounter from deployment through victory, mid-combat save and resume, reaction and consequence decisions, the death confirmation and progression screens. Audio checks covered the 1.125-second handoff to combat and avoiding a second introduction on resume.
- The touch check used an emulated 844×390 viewport at 3× device scale, producing a 1920×1080 physical frame. Physical phone testing remains useful.
- Use the [guide](GUIDE.md) to repeat checks and play. Only Journey v10 is supported.

## Published playtest

[Release 0.8.6](https://chad-bearsmith.github.io/MUTTS-Crawl/) was built from [622f8d3](https://github.com/Chad-Bearsmith/MUTTS-Crawl/commit/622f8d38641e6374ad4e3dfe95164c56ce73250f). [Verification and deployment](https://github.com/Chad-Bearsmith/MUTTS-Crawl/actions/runs/50454803538) both succeeded.

- Type checking, 224 automated tests, 36 browser checks and the packaged Journey checks passed. The update test installed a waiting worker, removed the previous cache and restored a save offline.
- The live HTML, JavaScript, CSS, service worker, manifest, launcher icons, favicon and sampled Selection cue matched the local files byte for byte. A clean Chromium profile started a Journey on Pages, reached the overworld and reloaded the save offline.
- A second isolated profile reopened 12 seeded encounters using the installed release. The Bestiary showed seven distinct forms in two pages. All name and portrait pixels matched the approved captures. The touch comparison highlighted only the active Next Page button. The rows were inert.
