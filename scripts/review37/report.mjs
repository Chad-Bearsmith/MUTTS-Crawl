import { readFileSync, writeFileSync } from 'node:fs'
import { design, roles } from './design.mjs'
import { rows } from './results.mjs'
import { attacks } from '../review36/pairs.mjs'
import { generateBuild } from '../../src/rules/starters.ts'
const ts = [0, 1, 2].flatMap((i) => rows(5, i))
const last = [0, 1, 2].flatMap((i) => rows(4, i))
const examples = [2384515111, 107166189, 4134159384, 1795957093, 1493806839]
const catalog = {},
  players = {}
const list = (b) =>
  b.skills
    .filter((p) => p.fn === 'Flaw')
    .map((f) => [
      f.name,
      f.points,
      f.labels
        .slice(1)
        .map((t) => '[' + t + ']')
        .join(' '),
      f.magnitude,
    ])
const matches = ts.map((r, i) => {
  if (!catalog[r.es]) {
    const { build, original } = design(r.es)
    catalog[r.es] = {
      flaws: list(build),
      earlier: list(design(r.es, 4).build),
      live: list(original),
      moves: build.skills.slice(0, 4).map((s) => s.name),
    }
  }
  const pkey = r.ps + '-' + r.index
  if (!players[pkey]) players[pkey] = [...attacks(generateBuild(r.ps, r.index)).elements]
  if (last[i].policy !== r.policy || last[i].seed !== r.seed) throw Error('Mismatched records')
  return {
    es: r.es,
    plan: r.plan,
    role: r.role,
    seed: r.seed,
    ps: r.ps,
    card: r.index + 1,
    damage: players[pkey],
    policy: r.policy,
    study: r.brief.study,
    release: r.brief.release,
    bare: r.brief.bare,
    earlier: last[i].brief.study,
  }
})
matches.sort(
  (a, b) =>
    Number(examples.includes(b.es)) - Number(examples.includes(a.es)) ||
    roles.indexOf(a.role) - roles.indexOf(b.role) ||
    a.plan.localeCompare(b.plan)
)
function explore(matches, catalog, roles) {
  const el = (id) => document.getElementById(id)
  const fields = ['role', 'plan', 'result', 'policy']
  for (const r of roles) el('role').add(new Option(r, r))
  for (const p of [...new Set(matches.map((m) => m.plan))].sort()) el('plan').add(new Option(p, p))
  let data = [],
    i = 0
  function draw() {
    const n = data.length,
      r = data[i]
    el('detail').hidden = !r
    el('prev').disabled = i === 0
    el('next').disabled = i >= n - 1
    el('count').textContent = n ? i + 1 + ' / ' + n.toLocaleString('en-US') : 'No matches'
    el('subtotal').textContent = n
      ? data.filter((t) => t.study[0] !== t.bare[0]).length + ' changes of winner compared with no Flaws'
      : 'Try a different filter.'
    if (!r) return
    const b = catalog[r.es]
    el('matchup').textContent = r.role + '  ×  ' + r.plan
    el('kit').textContent = b.moves.join(' · ')
    el('caption').textContent =
      'Party Damage types · ' +
      r.damage.join(', ') +
      '   /   ' +
      (r.policy === 'normal' ? 'Ordinary' : 'Attack first')
    el('fp').textContent = b.flaws.length + (b.flaws.length === 1 ? ' Flaw' : ' Flaws') + ' · 100 FP'
    const item = ([title, fp, tags, mag]) => title + ' · ' + fp + ' FP · ' + tags + ' · Magnitude ' + mag
    el('list').replaceChildren()
    for (const [name, fp, tags, m] of b.flaws) {
      const line = document.createElement('div'),
        title = document.createElement('strong'),
        cost = document.createElement('span'),
        body = document.createElement('span')
      title.textContent = name
      cost.textContent = fp + ' FP'
      cost.className = 'yes'
      body.textContent = tags + ' · Magnitude ' + m
      line.append(title, cost, body)
      el('list').append(line)
    }
    for (const key of ['live', 'earlier']) {
      const ul = el(key + 'List')
      ul.replaceChildren()
      for (const f of b[key]) {
        const li = document.createElement('li')
        li.textContent = item(f)
        ul.append(li)
      }
    }
    for (const k of ['bare', 'study', 'release', 'earlier']) {
      const [w, t] = r[k]
      el(k).textContent = (w ? 'Player won' : 'Foe won') + ' · ' + t + (t === 1 ? ' round' : ' rounds')
    }
    el('change').textContent =
      (r.study[0] === r.bare[0] ? 'Same winner' : 'Winner changed') + ' compared with no Flaws'
    el('seeds').textContent =
      'Enemy ' + r.es + ' · Player ' + r.ps + ' (draft ' + r.card + ') · Duel ' + r.seed
  }
  function filter() {
    data = matches.filter(
      (r) =>
        ['role', 'plan', 'policy'].every((k) => !el(k).value || el(k).value === r[k]) &&
        (!el('result').value ||
          {
            flip: r.study[0] !== r.bare[0],
            same: r.study[0] === r.bare[0],
            diff: r.study[0] !== r.release[0],
            growth: catalog[r.es].flaws.some((f) => f[2].includes('1 When')),
          }[el('result').value])
    )
    i = 0
    draw()
  }
  for (const k of fields) el(k).onchange = filter
  el('clear').onclick = () => {
    for (const k of fields) el(k).value = ''
    filter()
  }
  el('prev').onclick = () => {
    i--
    draw()
  }
  el('next').onclick = () => {
    i++
    draw()
  }
  filter()
}
const panel = `
<section id="pairs" class="study">
<div class="eyebrow">Designer view &nbsp; ◆ &nbsp; matched scenarios</div>
<h3>Inspect a generated foe</h3>
<p>Each Enemy filter opens on the example above. The live game keeps these sheets private.</p>
<div class="filters">
<label>Basic Foe<select id="role"><option value="">All five</option></select></label>
<label>Player<select id="plan"><option value="">All 64 archetypes</option></select></label>
<label>Comparison<select id="result"><option value="">All outcomes</option><option value="same">Same winner as no Flaws</option><option value="flip">Different winner from no Flaws</option><option value="diff">Different winner from live</option><option value="growth">Includes a growing Flaw</option></select></label>
<label>Play style<select id="policy"><option value="">Both policies</option><option value="normal">Ordinary</option><option value="pressure">Attack first</option></select></label></div>
<div class="bar"><button id="prev">← Prev</button><span id="count" aria-live="polite"></span><button id="next">Next →</button><button id="clear">Reset</button></div>
<div id="subtotal"></div>
<div id="detail"><div class="top"><b id="matchup"></b><strong id="fp"></strong></div>
<div id="kit"></div><div id="caption"></div>
<div id="list"></div>
<div class="outcomes"><div>Without Flaws<b id="bare"></b></div><div>Live<b id="release"></b></div><div>Proposed<b id="study"></b></div></div>
<div id="change"></div><details><summary>Compare live and earlier Flaws</summary><h4>Current playtest</h4><ul id="liveList"></ul><h4>Earlier pilot · <span id="earlier"></span></h4><ul id="earlierList"></ul></details>
<div id="seeds"></div></div>
<p class="note">Matched runs use identical starting dice. Different decisions may consume those rolls in a different order. A Flaw can matter even when the winner stays the same.</p>
</section>`
let n = 0
const guide = readFileSync(0, 'utf8')
  .replace(/^.*?<h1.*?<\/h1>\s*<p>.*?<\/p>/s, '')
  .replace(/<h2[^>]*>/g, () => '<h2 id="s' + ++n + '">')
  .replace('<h2 id="s2">', panel + '<h2 id="s2">')
  .replaceAll('<table', '<div class="scroll" tabindex="0"><table')
  .replaceAll('</table>', '</table></div>')
if (n !== 4) throw Error('Pipe the Pandoc HTML fragment into this script.')
const css = readFileSync('scripts/review37/report.css', 'utf8')
const safe = (x) => JSON.stringify(x).replaceAll('<', '\\u003c')
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MUTTS Crawl · Build Review 37 · Flaws as flavor</title><style>${css}</style></head>
<body><header><div><div class="eyebrow">MUTTS Crawl &nbsp; ◆ &nbsp; Build Review 37 &nbsp; / &nbsp; 0.8.23</div>
<h1>Flaws as flavor</h1><p>A procedural pilot for Basic Foes and personal Consequences. All experiments are separate from the live playtest.</p>
<div class="metrics"><div><b>5</b>Basic Foe archetypes</div><div><b>1,920</b>Matched scenarios</div><div><b>805</b>Retries after defeat</div></div></div></header>
<nav><div><a href="#s1">Design</a><a href="#pairs">Explore matchups</a><a href="#s2">Combat</a><a href="#s3">Consequences</a><a href="#s4">Checks &amp; scope</a></div></nav>
<main>${guide}</main><script>(${explore.toString()})(${safe(matches)},${safe(catalog)},${safe(roles)})</script></body></html>`
writeFileSync((process.argv[2] ?? '.artifacts/review37') + '/MUTTS-Crawl-Review-37.html', html)
