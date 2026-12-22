import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { tagText } from '../../src/tagText.ts'
const dir = process.argv[2] ?? '.artifacts/review40'
const { samples } = JSON.parse(readFileSync('.artifacts/review40/audit.json', 'utf8'))
assert.equal(samples.length, 1600)
const js = readFileSync('scripts/review40/explorer.js', 'utf8')
const css = readFileSync('scripts/review38/report.css', 'utf8')
let k = 0
const doc = readFileSync(0, 'utf8')
  .replace(/<h1[^>]*>.*?<\/h1>/, '')
  .replace(/<h2[^>]*>/g, () => '<h2 id="s' + ++k + '">')
  .replaceAll('<table>', '<div class="scroll"><table>')
  .replaceAll('</table>', '</table></div>')
  .replace(/<colgroup>[\s\S]*?<\/colgroup>/g, '')
assert.equal(k, 4)
const study = `<section class="study" id="browse"><div class="eyebrow">Field notes · 1,600 generated examples</div>
<h3>Choose a partnership</h3><div class="bar"><button id="start">Starting Build</button><button id="reward">Compare Rewards</button></div>
<div class="filters"><label>Player archetype<select id="plan"></select></label><label>Draw or Enemy package<select id="draw"></select></label></div>
<div class="bar"><button id="prev">Previous</button><button id="next">Next</button><small id="source"></small></div>
<div id="detail" aria-live="polite"><p id="summary"></p><div id="cards"></div></div></section>`
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MUTTS Crawl · Independent Skills</title><style>${css}
#browse button[aria-pressed=true]{background:#f2c47f;color:#241d30}
#cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px;margin-top:20px}
#cards article{background:#3a2e47;border-top:2px solid #f2c47f;padding:18px;overflow-wrap:anywhere}
#cards h4{font:700 1.52rem Georgia,serif;margin:0 0 5px;color:var(--gold)}
#cards h5{font-size:1rem;margin:16px 0 3px}
#cards small,#source{color:#aeebe0}#cards ul{padding:0;border-top:1px solid #705571}#cards li{list-style:none}
#cards .tags{color:#f1d6a8}#cards .tags, #cards li{font-size:.91rem}
@media print{h2:not(#s1){break-before:page}h2{margin-top:5pt}body{font-size:10.3pt;line-height:1.45}
header p,.metrics{display:none}h1{margin:8pt 0}main{padding-block:0}tr{break-inside:avoid}td,th{padding:4pt 5pt}}
</style></head><body>
<header><div><div class="eyebrow">MUTTS Crawl · Build Review 40 · Local proposal</div><h1>Independent Skills</h1>
<p>How a companion earns a place in a Build, what its weaknesses cost and when a second use deserves the owner’s AP.</p>
<div class="metrics"><div><b>8</b>starting partnerships</div><div><b>768</b>pairs of Reward choices</div><div><b>1,024</b>matched combat scenarios</div></div></div></header>
<nav><div><a href="#browse">Examples</a><a href="#s1">Roles</a><a href="#s2">Flaws</a><a href="#s3">Combat</a><a href="#s4">Checks</a></div></nav>
<main>${doc.replace('<h2 id="s1">', study + '<h2 id="s1">')}</main>
<script>const samples=${tagText(JSON.stringify(samples)).replaceAll('<', '\\u003c')};${js}</script></body></html>`
writeFileSync(dir + '/MUTTS-Crawl-Review-40.html', page)
