import { readFileSync, writeFileSync } from 'node:fs'
import { join } from './stats.mjs'
import { read } from './evidence.mjs'
import { enemyPlan } from '../../src/rules/enemy.ts'
import assert from 'node:assert/strict'
const dir = process.argv[2] ?? '.artifacts/review38'
const css = readFileSync('scripts/review38/report.css', 'utf8')
const js = readFileSync('scripts/review38/explorer.js', 'utf8')
const cases = join(4).map((r) => ({
  plan: r.plan,
  role: r.role,
  seed: r.seed,
  policy: r.policy,
  events: r.events,
  set: 'Original five foes',
  tier: 'Basic Foe',
  family: r.family,
  name: r.name,
  tag: r.tag,
  base: r.base[0],
  win: r.result[0].win,
  later: [enemyPlan(r.fresh), r.base[1], r.result[1].win],
}))
for (const [pool, file, set] of [
  ['broad', 'updated', 'All archetypes'],
  ['extra', 'validate', 'New seeds'],
]) {
  for (let i = 0; i < 3; i++) {
    const losses = read('review38/' + pool + '-' + i).filter((r) => !r.win)
    for (const [j, r] of read('review38/' + file + '-' + i).entries()) {
      const source = losses[j]
      assert.equal(r.seed, source.seed)
      const { plan, role, seed, policy, tier, events } = source
      cases.push({
        plan,
        role,
        seed,
        policy,
        tier,
        events,
        set,
        family: r.family,
        name: r.name,
        tag: r.tag,
        base: r.base,
        win: r.win,
      })
    }
  }
}
assert.equal(cases.length, 1428)
let k = 0
const body = readFileSync(0, 'utf8')
  .replace(/<h1[^>]*>.*?<\/h1>/, '')
  .replace(/<h2[^>]*>/g, () => '<h2 id="s' + ++k + '">')
  .replaceAll('<table>', '<div class="scroll"><table>')
  .replaceAll('</table>', '</table></div>')
  .replace(/<colgroup>[\s\S]*?<\/colgroup>/g, '')
assert.equal(k, 3)
const panel = `<section class="study" id="browse" aria-label="Defeat examples">
<div class="eyebrow">Field notes · 1,428 simulated defeats</div>
<h3>What happened to this character?</h3>
<p>Pick an effect or a Build to see which event made it eligible. The paired retry starts at full health against the same foe with the same dice in both versions.</p>
<div class="filters">
<label>Consequence<select id="family"><option value="">All families</option></select></label>
<label>Player Build<select id="plan"><option value="">All player Builds</option></select></label>
<label>Enemy tier<select id="tier"><option value="">All tiers</option></select></label>
<label>Retry outcome<select id="outcome"><option value="">All results</option><option value="flip">Winner changed</option><option value="loss">Win became a defeat</option><option value="gain">Defeat became a win</option></select></label>
</div>
<div class="bar"><button id="prev">Previous</button><button id="next">Next</button><button id="reset">Clear filters</button><span id="count" role="status"></span></div>
<div id="ratings"></div><div id="detail" aria-live="polite"></div></section>`
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MUTTS Crawl · Personal Consequences</title><style>${css}</style></head><body>
<header><div><div class="eyebrow">MUTTS Crawl · Build Review 38 · Pilot</div>
<h1>What a defeat leaves behind</h1><p>A character who escaped a snare might be easier to trap next time. They can still walk freely until another snare catches them.</p>
<div class="metrics"><div><b>10</b>Consequence families</div><div><b>67</b>distinct effects offered</div><div><b>18 of 1,428</b>retries changed winner</div></div>
</div></header>
<nav><div><a href="#browse">Examples</a><a href="#s1">Consequences</a><a href="#s2">Results</a><a href="#s3">Checks</a></div></nav>
<main>${body.replace('<h2 id="s1">', panel + '<h2 id="s1">')}</main>
<script>const cases=${JSON.stringify(cases).replaceAll('<', '\\u003c')};${js}</script></body></html>`
writeFileSync(dir + '/MUTTS-Crawl-Review-38.html', html)
