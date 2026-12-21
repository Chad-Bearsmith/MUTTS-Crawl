import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = '.artifacts/review34/'
const read = (name) => JSON.parse(readFileSync(dir + name + '.json', 'utf8'))
const median = (a) => {
  const s = a.slice().sort((a, b) => a - b)
  return +((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2).toFixed(2)
}
const sum = (list, key) => list.reduce((n, x) => n + (x[key] || 0), 0)
const runs = ['runs-0', 'runs-32', 'follow-0', 'follow-32', 'limits-0'].flatMap(read)
const groups = Object.groupBy(runs, (r) => r.mode)
const total = {}
for (const [mode, rows] of Object.entries(groups)) {
  assert.equal(rows.length, 128)
  assert.equal(new Set(rows.map((r) => r.plan)).size, 64)
  for (const [i, r] of rows.entries()) {
    const base = groups.direct[i]
    for (const k of ['seed', 'choice', 'plan', 'kiln', 'depth', 'goal']) assert.equal(r[k], base[k])
  }
  const wins = rows.filter((x) => x.cleared)
  total[mode] = {
    ...Object.fromEntries(
      [
        'fights',
        'wins',
        'cleared',
        'scenes',
        'recovery',
        'rest',
        'hurt',
        'coins',
        'gear',
        'gearHeld',
        'wealth',
        'timeout',
        'guard',
        'merchant',
        'affordable',
        'slots',
      ].map((k) => [k, sum(rows, k)])
    ),
    use: rows.filter((x) => x.scenes).length,
    equipment: rows.filter((x) => x.gear > 0).length,
    walk: median(rows.map((x) => x.steps / 45)),
    finishedWalk: wins.length ? median(wins.map((x) => x.steps / 45)) : null,
    spent: rows.filter((x) => x.spent).length,
    full: rows.filter((x) => x.scenes === 3).length,
    netOnWin: wins.length ? median(wins.map((x) => x.wealth)) : null,
  }
}
const pairs = {}
for (const [a, b] of [
  ['direct', 'loot'],
  ['noCamp', 'one'],
  ['loot', 'one'],
  ['loot', 'extra'],
  ['chests', 'loot'],
  ['vault', 'loot'],
]) {
  const rows = groups[b]
  pairs[a + '-' + b] = [
    rows.filter((r, i) => r.cleared > groups[a][i].cleared).length,
    rows.filter((r, i) => r.cleared < groups[a][i].cleared).length,
  ]
}
const repeat = {}
for (const m of ['', '-chests', '-vault']) {
  const { rows, shelves, dupes } = read('returns' + m)
  const final = rows.filter((r) => r.trip === 5)
  assert.equal(final.length, 32)
  repeat[m || 'all'] = {
    shelves,
    dupes,
    median: median(final.map((t) => t.wealth - 100)),
    min: Math.min(...final.map((t) => t.wealth - 100)),
    max: Math.max(...final.map((t) => t.wealth - 100)),
    coins: sum(rows, 'coins'),
    resale: sum(rows, 'resale'),
    walking: median(final.map((t) => (t.steps + t.world) / 45)),
  }
}
const timing = Object.fromEntries(
  Object.entries(Object.groupBy(groups.direct, (r) => r.depth)).map(([k, rows]) => [
    k,
    [
      rows.length,
      median(rows.map((r) => r.steps / 45)),
      median(groups.loot.filter((x) => x.depth == k).map((x) => x.steps / 45)),
    ],
  ])
)
const stats = { total, pairs, repeat, timing, runs: runs.length, battles: sum(runs, 'fights') }
writeFileSync(dir + 'results.json', JSON.stringify(stats))
writeFileSync(
  dir + 'routes.csv',
  [
    Object.keys(runs[0])
      .map((k) => (k === 'loan' ? 'earningsBeforeLastSettledFight' : k))
      .join(',') + ',timeout',
    ...runs.map((r) =>
      [...Object.keys(runs[0]).map((k) => JSON.stringify(r[k])), r.timeout || 0].join(',')
    ),
  ].join('\n') + '\n'
)
console.log(stats)
