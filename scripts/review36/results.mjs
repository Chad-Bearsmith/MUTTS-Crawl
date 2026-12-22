import assert from 'node:assert/strict'
import fs from 'node:fs'
import { generateEnemy } from '../../src/rules/enemy.ts'
import { possible } from './pairs.mjs'
const rows = process.argv
  .slice(2)
  .flatMap((file) =>
    fs
      .readFileSync(file, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
  )
  .sort((a, b) => a.i - b.i || a.j - b.j)
assert.equal(rows.length, 4096)
assert.equal(new Set(rows.map((r) => r.plan + '-' + r.name)).size, 4096)
const pool = new Map()
for (const r of rows) {
  if (!pool.has(r.es))
    pool.set(
      r.es,
      generateEnemy(r.es).skills.filter((p) => p.fn === 'Flaw')
    )
  const f = pool.get(r.es)
  assert.deepEqual(
    f.map((p) => p.name),
    r.flaws
  )
  const a = { elements: new Set(r.damage), bane: r.bane }
  r.match = f.filter((t) => possible(t, a)).reduce((n, t) => n + t.points, 0)
  r.slow = f.some((t) => t.labels.includes('Hinder Initiative'))
}
function scores(group) {
  const n = group.length,
    count = (f) => group.filter(f).length
  return {
    n,
    none: count((r) => !r.match),
    partial: count((r) => r.match > 0 && r.match < 100),
    full: count((r) => r.match === 100),
    matchFP: group.reduce((s, r) => s + r.match, 0) / n,
    first: count((r) => r.initiative),
    changed: count((r) => r.changed),
    turns: count((r) => r.rounds !== r.baseRounds),
    wins: count((r) => r.won),
    base: count((r) => r.baseline),
    better: count((r) => r.won > r.baseline),
    worse: count((r) => r.won < r.baseline),
  }
}
if (process.env.PAIR_OUTPUT)
  fs.writeFileSync(process.env.PAIR_OUTPUT, rows.map((row) => JSON.stringify(row)).join('\n') + '\n')
const patterns = {}
for (const p of [...new Set(rows.map((r) => r.pattern))].sort())
  patterns[p] = scores(rows.filter((r) => r.pattern === p))
console.log(
  JSON.stringify(
    {
      all: scores(rows),
      none: scores(rows.filter((r) => !r.match)),
      slow: scores(rows.filter((r) => r.slow)),
      patterns,
      noCore: scores(rows.filter((r) => r.pattern === 'Exposed Core' && !r.match)),
      examples: [
        rows.find((r) => !r.match && r.changed),
        rows.find((r) => r.initiative && r.won !== r.baseline),
        rows.find((r) => r.pattern === 'Exposed Core' && r.won > r.baseline),
      ],
    },
    null,
    2
  )
)
