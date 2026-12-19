# Batch 10c v1 · Boss Music and Musical Transitions

Prepare an isolated review of one seamless Boss theme, a combat introduction for both battle tracks, a victory fanfare and a dungeon completion cue. Keep the approved 10a and 10b masters and the six Pulse effects unchanged. Keep the game and Pages untouched.

- [x] Verify the references and identify the Bellwater motif, sounds, levels and tempo relationships.
- [x] Compose the four pieces and audition them together. Check phrase and loop boundaries, dynamic contrast, stereo and mono.
- [x] Test transitions with approved scenes and effects, repeated playback, mute, keyboard and touch.
- [x] Verify isolated exports, hashes and reproducibility. Submit for designer review.
- [x] All four [10c v1 masters](../../approved/music-10c-v1/SHA256SUMS) and the reviewed transitions are approved. Integration is pending the playable rebuild.

## Reproduction

Use a separate working copy for listening exports. Place the approved UI Revision 2 export in `UI-Review-v2` under the chosen downloads directory. Its frames are checked against the repository manifest. The scripts default to `/workspace/shared/downloads`.

1. Run `python Source/suite.py` here to render reference WAVs. Copy `Source/` and `Read-Me.txt` to the submission folder `Batch-10c-v1/`. Run that copy of the score in a fresh process to render its four masters.
2. Create `Listen/` and `Review/` inside the submission folder. Run `python mix.py`, `python room.py` and `python verify.py` here. Each takes the downloads directory as an optional argument. The previews use FFmpeg and the approved local 10a, 10b and Pulse sources.
3. Run `node check.cjs` with the submission folder as its argument. It uses Playwright and offline Chromium. Compare the outputs with the [submission manifest](../../batch-10c-v1.sha256). The preview uses the 10b review layout with new controls for pickups, releases and single plays.
