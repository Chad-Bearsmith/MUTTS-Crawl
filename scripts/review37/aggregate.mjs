import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { rows } from './results.mjs'
import { roles, design } from './design.mjs'
import { attacks, pool } from '../review36/pairs.mjs'
import { generateEnemy } from '../../src/rules/enemy.ts'
const read = (f) => readFileSync('.artifacts/review37/' + f, 'utf8')
const lines = (f) =>
  read(f + '.jsonl')
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s))
const folds = [0, 1, 2]
const tests = folds.flatMap((i) => rows(5, i))
assert.equal(tests.length, 1920)
assert.equal(new Set(tests.map((t) => [t.seed, t.policy].join('/'))).size, 1920)
const earlier = folds.flatMap((i) => rows(4, i))
const count = (list, f) => list.filter(f).length
function stats(rows, arm = 'study') {
  const value = (r) => r.brief[arm],
    base = (r) => r.brief.bare
  const won = count(rows, (r) => value(r)[0])
  return {
    n: rows.length,
    won,
    first: count(rows, (r) => value(r)[2] !== base(r)[2]),
    rounds: count(rows, (r) => value(r)[1] !== base(r)[1]),
    changed: count(rows, (r) => r.vsBare[arm]),
    flips: count(rows, (r) => value(r)[0] !== base(r)[0]),
    gain: count(rows, (r) => value(r)[0] > base(r)[0]),
    loss: count(rows, (r) => value(r)[0] < base(r)[0]),
  }
}
const arms = { prior: stats(earlier) }
for (const arm of ['bare', 'release', 'tempo', 'static', 'study']) arms[arm] = stats(tests, arm)
const byRole = Object.fromEntries(
  roles.map((role) => {
    const ts = tests.filter((t) => t.role === role)
    return [
      role,
      {
        ...stats(ts),
        release: stats(ts, 'release').won,
        work: count(ts, (t) => t.impact),
        lowest: Math.min(...ts.map((t) => t.weakest ?? Infinity)),
        peak: Math.max(...ts.map((t) => t.peak)),
      },
    ]
  })
)
const outcomes = folds.flatMap((i) => lines('return-' + i))
const next = folds.flatMap((i) => lines('new-' + i))
assert.equal(
  next.length,
  count(tests, (r) => !r.brief.study[0])
)
assert.equal(outcomes.length, next.length)
const rematches = next.map((r, i) => {
  const old = outcomes[i]
  assert.deepEqual([r.seed, r.policy, r.family], [old.seed, old.policy, old.family])
  return { ...r, original: old.outcomes }
})
const calc = (rows) => ({
  n: rows.length,
  control: count(rows, (t) => t.original[0]),
  live: count(rows, (t) => t.original[1]),
  direct: count(rows, (t) => t.original[2]),
  revised: count(rows, (t) => t.retry),
  changes: count(rows, (t) => t.original[0] !== t.retry),
  newControl: count(rows, (t) => t.second[0]),
  newRevised: count(rows, (t) => t.second[1]),
  newChanges: count(rows, (t) => t.second[0] !== t.second[1]),
})
const rematch = { all: calc(rematches) }
for (const [family, list] of Object.entries(Object.groupBy(rematches, (r) => r.family)))
  rematch[family] = calc(list)
const en = pool().en,
  typeSources = {}
for (const [name, seeds] of en) {
  const types = new Set(seeds.flatMap((seed) => [...attacks(generateEnemy(seed)).elements]))
  for (const t of types) (typeSources[t] ??= []).push(name)
}
for (const r of next.filter((x) => x.family === 'Scar')) assert(typeSources[r.tag.slice(8)]?.length)
const population = new Set(tests.map((r) => r.es))
const loads = [...population].map((s) => design(s).build.skills.slice(4))
const mixed = loads.filter((g) =>
  g.some((p) => p.bindings.some((t) => t.id === 'flaw.n-when-x-success'))
).length
const distinct = new Set(loads.map((g) => JSON.stringify(g.map((p) => [p.name, p.labels, p.magnitude]))))
  .size
const byPolicy = Object.fromEntries(
  ['normal', 'pressure'].map((k) => [k, stats(tests.filter((t) => t.policy === k))])
)
console.log(
  JSON.stringify(
    {
      arms,
      byPolicy,
      byRole,
      rematch,
      foes: population.size,
      distinct,
      mixed,
      typeSources: Object.fromEntries(Object.entries(typeSources).map(([k, v]) => [k, v.length])),
    },
    null,
    2
  )
)
