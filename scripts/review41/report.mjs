import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = (name) =>
  readFileSync('.artifacts/review41/' + name + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse)
const main = read('new'),
  off = read('mute'),
  old = read('old'),
  high = read('auto')
const manual = read('shared')
assert.equal(main.length, 1024)
assert.equal(high.length, 128)
assert.equal(manual.length, main.filter((r) => r.own).length)
for (const r of manual) {
  assert(main[r.i].own)
  assert.equal(r.role, main[r.i].role)
}
for (const r of main) {
  assert.equal(r.plan, old[r.i].plan)
  assert.equal(r.role, off[r.i].role)
  assert(!off[r.i].used)
}
const count = (rows, k) => rows.filter((row) => row[k] > 0).length
const sum = (rows, k) => rows.reduce((s, r) => s + r[k], 0)
const stats = (rows) => ({
  n: rows.length,
  ...Object.fromEntries(['used', 'helped', 'won', 'down', 'again'].map((k) => [k, count(rows, k)])),
  uses: sum(rows, 'used'),
  effects: sum(rows, 'helped'),
})
function matched(rows) {
  const muted = rows.map((r) => off[r.i])
  return {
    ...stats(rows),
    muted: count(muted, 'won'),
    wonOnly: rows.filter((r) => r.won && !off[r.i].won).length,
    lostOnly: rows.filter((r) => !r.won && off[r.i].won).length,
    previous: count(
      rows.map((r) => old[r.i]),
      'won'
    ),
  }
}
for (const [key, rows] of Object.entries({
  starter: main.slice(0, 512),
  reward: main.slice(512),
  direct: main.filter((r) => r.own),
  react: main.filter((r) => !r.own),
  all: main,
}))
  console.log(key, JSON.stringify(matched(rows)))
console.log('owner pays', JSON.stringify(stats(manual)))
const by = (key) => high.map((r) => r[key])
for (const key of ['one', 'two']) console.log(key, JSON.stringify(stats(by(key))))
for (const [name, rows] of Object.entries(Object.groupBy(high, (r) => r.two.role)))
  console.log(
    name,
    rows.length,
    ...['one', 'two'].map((key) =>
      ['won', 'helped', 'down', 'again']
        .map((k) =>
          count(
            rows.map((r) => r[key]),
            k
          )
        )
        .join('/')
    )
  )
for (const [plan, rows] of Object.entries(Object.groupBy(main.slice(0, 512), (r) => r.plan))) {
  const s = matched(rows)
  console.log(plan, s.used, s.helped, s.won, s.muted, s.previous)
}
