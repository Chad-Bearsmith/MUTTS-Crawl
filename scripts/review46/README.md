# Reproduce Build Review 46

Run from the project root on Node 24 after installing dependencies. These tools write only to a local output directory and use synthetic Journeys. The default directory is `.artifacts/review46`.

```sh
npm run check
npm test
npm run build
CHROMIUM_PATH=/usr/bin/chromium npm run test:browser -- --workers=1
node scripts/review46/audit.mjs
node scripts/review46/combat.mjs
node scripts/review46/explorer.mjs
node scripts/review46/verify.mjs
node scripts/review46/browser.mjs
```

- **audit** reads 64 seeds and Build choices from `starters.json`. It compares the original outfitter and current Market in 16 towns over eight cycles at constant ownership. It tests prices, sale, transfer, scoring, the two ownership Tags, and compile-time conversion of starting Skills. It saves the Tag coverage CSV, aggregate counts and the first two towns' first two cycles.
- **combat** uses the Review 41 policy to try one purchased companion per Build against Basic Foes. Only idle signatures get up to four follow-ups. It also exercises all applicable new Recovery tonics at every price on a wounded party and a fully recovered one.
- **explorer** turns those 768 sampled offers into a standalone HTML ledger. **verify** checks its controls and width offline. **browser** uses a separate Vite preview on port 4291 with temporary profiles for native and phone flows, including purchase, Party inspection, reload and resale. The two interface fixtures start with 300 Wealth.
- **returns** is an optional historical comparison. Run `node scripts/review46/returns.mjs .artifacts/review45 .artifacts/review46` with the 128 sets of v18 checkpoints and route JSON files recorded on the Review 45 baseline. Never feed post-change routes into the baseline. This pass restores the old shelf, holds each visit's wallet and inventory fixed, applies the new snapshot from the first recorded return of each cycle, buys on isolated branches, saves, resumes and resells.

The [design guide](../../docs/EQUIPMENT-DESIGN.md) describes the policy. The [review](../../docs/BUILD-REVIEW-46.md) explains the measurements and limitations.
