import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { derive, directions } from '../../../src/dungeon/layout.ts'
import { discover } from '../../../src/dungeon/explore.ts'
import { sources, themes } from './catalog.mjs'
import { family, assign, atBattle, worldPlan } from './plan.mjs'
const root = '.artifacts/themes/'
mkdirSync(root, { recursive: true })
const rows = [0, 128, 256, 384].flatMap((i) =>
  readFileSync('.artifacts/frequency/sites-' + i + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x))
)
const count = (a, p) => a.filter(p).length
const active = (s) => s.id !== 'clear'
const interactive = (s) => sources[s.id]?.interactable
const groups = Map.groupBy(
  rows.filter((s) => s.where !== 'world'),
  (s) => s.origin + '/' + s.site
)
assert.equal(groups.size, 8192)
const results = [],
  visits = []
function record(s, p, theme = '') {
  const {
    origin,
    site,
    choice,
    place,
    seed,
    where,
    tier,
    kind,
    opposingColumns,
    gated,
    floor,
    index,
    depth,
    mist,
    special,
  } = s
  const { id, pattern } = p
  results.push({
    origin,
    site,
    choice,
    place,
    seed,
    where,
    tier,
    kind,
    opposingColumns,
    gated,
    floor,
    index,
    depth,
    mist,
    special,
    id,
    pattern,
    theme,
    dry: atBattle(p, true).id,
  })
}
function explore(m) {
  const seen = new Set([m.start])
  for (const pos of seen)
    for (const d of directions) if (m.ground.has(pos + d) && !m.flood.has(pos + d)) seen.add(pos + d)
  return seen
}
const comparison = {}
for (const s of rows) if (s.where === 'world') record(s, worldPlan(s))
for (const group of groups.values()) {
  const { origin, site, place, depth } = group[0]
  const seed =
    site >= 12
      ? derive(origin, 'entrance/' + site)
      : place === 'Sunken Kiln'
        ? derive(origin, 'kiln')
        : origin
  const d = discover(seed, 0, place !== 'Sunken Kiln' && derive(seed, 'moon/0') % 4 === 0, 100)
  const access = d.maps.map(explore)
  for (const s of group) {
    const spawn = d.maps[s.floor].spawns[s.index]
    assert.equal(s.seed, spawn.seed)
    s.gated = !access[s.floor].has(spawn.pos)
  }
  const f = family(origin, site, 0, place, depth)
  const baseline = assign(f, group, 'uniform')
  const weighted = assign(f, group, 'weighted')
  const rotate = assign(f, group, 'weighted-rotate')
  const plans = assign(f, group)
  assert.deepEqual(assign(JSON.parse(JSON.stringify(f)), group.toReversed()), plans)
  assert.deepEqual(baseline.map(active), plans.map(active))
  assert.deepEqual(
    weighted.map((s) => s.id),
    plans.map((s) => s.id)
  )
  for (const [arm, p] of Object.entries({ uniform: baseline, weighted, rotate, balanced: plans })) {
    const a = (comparison[arm] ??= {
      visits: 0,
      withSource: 0,
      multiple: 0,
      lead: 0,
      same: 0,
      exact: 0,
      sameColumnAgain: 0,
    })
    const b = p.filter(active)
    a.visits++
    if (b.length) a.withSource++
    if (b.length >= 2) a.multiple++
    if (b.some((x) => x.id === f.pool[0])) a.lead++
    if (b.length > new Set(b.map((x) => x.id)).size) a.same++
    if (b.length > new Set(b.map((x) => x.id + x.pattern)).size) a.exact++
    const last = new Map()
    for (const x of b) {
      if (last.get(x.id) === x.pattern) a.sameColumnAgain++
      last.set(x.id, x.pattern)
    }
  }
  const direct = plans.filter(active)
  const dry = plans.map((p) => atBattle(p, true)).filter(active)
  const pool = f.pool.join(' ')
  const summary = {
    origin,
    site,
    place,
    depth,
    theme: f.theme,
    pool,
    slots: group.length,
    n: direct.length,
    drained: dry.length,
    distinct: new Set(direct.map((p) => p.id)).size,
    interactive: count(direct, interactive),
    lead: count(direct, (p) => p.id === f.pool[0]),
    pattern: direct.map((p) => p.id + p.pattern).join(' '),
  }
  visits.push(summary)
  for (const [j, s] of group.entries()) {
    const p = plans[j]
    assert.equal(p.seed, s.seed)
    if (active(p)) {
      assert(f.pool.includes(p.id))
      assert(!s.gated || !sources[p.id].wet)
      if (s.guardian) assert(themes[place][f.theme].slice(0, 2).includes(p.id))
    }
    record(s, p, f.theme)
  }
}
assert.equal(results.length, rows.length)
assert.equal(new Set(results.map((s) => s.seed)).size, results.length)
const groupBy = (list, key, stats) =>
  Object.fromEntries(Object.entries(Object.groupBy(list, key)).map(([k, v]) => [k, stats(v)]))
const sites = (a) => ({
  sites: a.length,
  zoned: count(a, active),
  pct: (100 * count(a, active)) / a.length,
  dry: count(a, (s) => s.dry !== 'clear'),
  interactive: count(a, interactive),
})
const overview = (a) => ({
  visits: a.length,
  zero: count(a, (v) => !v.n),
  one: count(a, (v) => v.n === 1),
  more: count(a, (v) => v.n >= 2),
  dryZero: count(a, (v) => !v.drained),
  repeated: count(a, (v) => v.distinct < v.n),
  varied: count(a, (v) => v.distinct > 1),
  interactive: count(a, (v) => v.interactive > 0),
})
const dungeon = results.filter((s) => s.where !== 'world')
const aggregate = (a) => ({
  all: sites(a),
  dungeon: sites(a.filter((s) => s.where !== 'world')),
  ...groupBy(a, (s) => s.where, sites),
})
const report = {
  rates: aggregate(results),
  first: aggregate(results.filter((s) => s.origin < 256)),
  second: aggregate(results.filter((s) => s.origin >= 256)),
  fields: groupBy(results, (s) => s.place, sites),
  sources: groupBy(results.filter(active), (s) => s.id, sites),
  visits: {
    all: overview(visits),
    ...groupBy(visits, (v) => v.depth, overview),
    ...groupBy(visits, (v) => v.theme, overview),
  },
  size: groupBy(visits, (v) => v.pool.split(' ').length, overview),
  comparison,
}
for (const dry of [false, true]) {
  const label = dry ? 'drainFirst' : 'fightFirst'
  const scenario = { sites: 0, active: 0, one: 0, inter: 0 }
  // Short route. Choose one reachable optional uniformly per floor when
  // there is one, plus the required fight. Exact conditional expectation.
  for (const group of Map.groupBy(dungeon, (s) => s.origin + '/' + s.site).values()) {
    const list = group.filter((s) => dry || !s.gated)
    const buckets = Map.groupBy(list, (s) => (s.where === 'required' ? 'guardian' : s.floor))
    let miss = 1,
      none = 1
    for (const b of buckets.values()) {
      const prob = count(b, (s) => (dry ? s.dry !== 'clear' : active(s))) / b.length
      scenario.sites++
      scenario.active += prob
      miss *= 1 - prob
      none *= 1 - count(b, interactive) / b.length
    }
    scenario.one += 1 - miss
    scenario.inter += 1 - none
  }
  report[label] = {
    fights: scenario.sites / groups.size,
    rate: scenario.active / scenario.sites,
    visit: scenario.one / groups.size,
    inter: scenario.inter / groups.size,
  }
}
const write = (n, data) => writeFileSync(root + n, data)
write('survey.json', JSON.stringify(report, null, 2) + '\n')
write('visits.jsonl', visits.map((s) => JSON.stringify(s) + '\n').join(''))
write(
  'active.jsonl',
  results
    .filter(active)
    .map((s) => JSON.stringify(s) + '\n')
    .join('')
)
write(
  'sites.csv',
  'origin,site,seed,where,field,floor,index,theme,source,columns,drainedSource,interactive,behindFloodGate\n' +
    results
      .map(
        (s) =>
          [
            s.origin,
            s.site,
            s.seed,
            s.where,
            s.place,
            s.floor,
            s.index,
            s.theme,
            s.id,
            s.pattern,
            s.dry,
            !!interactive(s),
            s.gated,
          ].join(',') + '\n'
      )
      .join('')
)
console.table(report.rates)
console.table(comparison)
console.table(report.visits)
console.log(report.fightFirst, report.drainFirst)
