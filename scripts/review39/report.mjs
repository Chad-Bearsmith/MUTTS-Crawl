import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { sets } from './stats.mjs'
import { read } from '../review38/evidence.mjs'
const dir = process.argv[2] ?? '.artifacts/review39'
const css = readFileSync('scripts/review38/report.css', 'utf8')
const js = readFileSync('scripts/review39/explorer.js', 'utf8')
const cases = sets('p2').map(
  ({ name, family, plan, role, band, seed, policy, labels, mag, fp, trials }) => ({
    name,
    family,
    plan,
    role,
    band,
    seed,
    policy,
    labels,
    mag,
    fp,
    trials,
  })
)
const enemies = read('review39/catalog')
assert.equal(cases.length, 1428)
assert.equal(enemies.length, 2304)
let k = 0
const body = readFileSync(0, 'utf8')
  .replace(/<h1[^>]*>.*?<\/h1>/, '')
  .replace(/<h2[^>]*>/g, () => '<h2 id="s' + ++k + '">')
  .replaceAll('<table>', '<div class="scroll"><table>')
  .replaceAll('</table>', '</table></div>')
  .replace(/<colgroup>[\s\S]*?<\/colgroup>/g, '')
assert.equal(k, 3)
const panel = `<section class="study" id="browse" aria-label="Generated examples">
<div class="eyebrow">Field notes · Generated examples</div>
<h3>Compare the weaknesses</h3>
<div class="bar tabs"><button aria-pressed="true" id="pc">Players</button><button aria-pressed="false" id="enemy">Enemies</button></div>
<div id="personal">
<div class="filters">
<label>Consequence<select id="family"><option value="">All families</option></select></label>
<label>Strength at selection<select id="band"><option value="">All strengths</option><option value="0">Light</option><option value="1">Moderate</option><option value="2">Pronounced</option></select></label>
<label>Player archetype<select id="plan"><option value="">All players</option></select></label>
<label>Outcome<select id="winner"><option value="">All results</option><option value="0">Changed on retry</option><option value="1">Changed against another foe</option></select></label>
</div>
<div class="bar"><button id="prev">Previous</button><button id="next">Next</button><button id="reset">Clear filters</button><span id="count" role="status"></span></div>
<div id="detail" aria-live="polite"></div></div>
<div id="rivals" hidden><div class="filters">
<label>Enemy archetype<select id="role"></select></label><label>Tier<select id="tier"></select></label></div>
<p>Compare three generated Builds of the same archetype at the same FP budget. Their individual Skills may also vary.</p>
<div id="cards" aria-live="polite"></div></div></section>`
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MUTTS Crawl · Flaw variety</title><style>${css}
.tabs button[aria-pressed=true]{color:#241d30;background:#f2c47f}
#cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
#cards article{background:#3b2e47;padding:16px 14px;min-width:0;border-top:2px solid #f2c47f}
#cards h4{margin:0;color:var(--gold);font:700 1.26rem Georgia,serif}
#cards p{font-size:.9rem;overflow-wrap:anywhere}
#cards small,#detail small{display:block;color:#a9e3d9}#detail .note{color:#dbcbe4}
@media(max-width:790px){#cards{grid-template-columns:1fr}}
@media print{body{font-size:9.7pt;line-height:1.32}h3{font-size:13pt}h2{font-size:17pt}header p,.metrics{display:none}h1{margin:7pt 0}main{padding-block:0}td,th{padding:3.5px 6px}}
</style></head><body><header><div><div class="eyebrow">MUTTS Crawl · Build Review 39 · Local playtest</div>
<h1>Flaws with different stakes</h1><p>Some change a single roll. Others change the way you approach an entire fight.</p>
<div class="metrics"><div><b>307</b>personal variants observed</div><div><b>25–100 FP</b>observed personal prices</div><div><b>2,304</b>Enemy Builds checked</div></div>
</div></header><nav><div><a href="#browse">Examples</a><a href="#s1">Players</a><a href="#s2">Enemies</a><a href="#s3">Results</a></div></nav>
<main>${body.replace('<h2 id="s1">', panel + '<h2 id="s1">')}</main>
<script>const cases=${JSON.stringify(cases).replaceAll('<', '\\u003c')},enemies=${JSON.stringify(enemies).replaceAll('<', '\\u003c')};${js}</script></body></html>`
writeFileSync(dir + '/MUTTS-Crawl-Review-39.html', html)
