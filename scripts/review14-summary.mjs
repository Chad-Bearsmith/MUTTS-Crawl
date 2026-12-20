// Reconcile all experimental draws, including order and AP. Repeated
// observations of the same party must remain identifiable in the report.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { schedule } from './review12.mjs'
import { read, key, paired } from './review14.mjs'
const [root, out] = process.argv.slice(2)
const audit = JSON.parse(readFileSync(join(out, 'audit.json')))
const ids = new Set(audit.journeys.filter((j) => j.comparison).map((j) => j.priority + '/' + j.seed))
assert.equal(ids.size, 15)
const select = (r) => ids.has(r.priority + '/' + r.seed)
const get = (dir, name) =>
  readdirSync(join(dir, name))
    .filter((f) => f.endsWith('.gz'))
    .flatMap((f) => read(join(dir, name, f)))
const map = (rows) => new Map(rows.map((r) => [key(r), r]))
const count = (rows, flag) => rows.filter((r) => r[flag]).length
const sets = {}
const full = ['base', 'innate', 'shield', 'reserve']
const focus = ['swap', 'lean', 'veil', 'both', 'bothVeil', 'pressure', 'bypass', 'varied', 'late']
const elites = ['eliteBase', 'general', 'generalLate']
for (const name of [...full, ...focus, ...elites]) {
  sets[name] = get(out, name)
  assert(sets[name].every((r) => r.arm === name))
}
const plans = get(out, 'plans')
for (const arm of ['plans', 'freshLate', 'freshPlans']) sets[arm] = plans.filter((r) => r.arm === arm)
assert.equal(plans.length, 750)
const live = map(get(root, 'live'))
const earlier = map(get(root, 'earlier').filter((r) => r.band === 175))
const holdout = map(sets.freshLate)
const guard = map(sets.shield)
const table = {}
function record(label, rows) {
  const boss = rows.filter((r) => r.first === 'enemy0')
  const player = rows.filter((r) => r.first === 'player')
  assert.equal(boss.length + player.length, rows.length)
  table[label] = {
    n: rows.length,
    playerWins: count(rows, 'won'),
    bossFirst: boss.length,
    playerActedSecond: count(boss, 'answer'),
    playerWonSecond: count(boss, 'won'),
    playerFirst: player.length,
    bossActedSecond: count(player, 'answer'),
    bossWonSecond: player.length - count(player, 'won'),
    longestNormal: Math.max(...rows.map((r) => r.round - 2)),
  }
}
let repeated = 0
for (const [name, rows] of Object.entries(sets)) {
  const check = elites.includes(name) ? earlier : name.startsWith('fresh') ? holdout : live
  const n = full.includes(name)
    ? 990
    : elites.includes(name)
      ? 190
      : name.startsWith('fresh')
        ? 150
        : 450
  assert.equal(rows.length, n, name)
  assert.equal(map(rows).size, n, name)
  const draws = new Set(rows.map((r) => r.draw))
  assert.deepEqual(
    draws,
    new Set(
      elites.includes(name)
        ? schedule(1)
        : name.startsWith('fresh')
          ? schedule(1, 0xc0ffee14)
          : schedule(3)
    )
  )
  for (const r of rows) {
    assert.equal(r.band, elites.includes(name) ? 175 : 200)
    if (!full.includes(name) && !elites.includes(name)) assert(select(r))
    const control = check.get(key(r))
    assert(control)
    paired(r, control)
    if (name === 'reserve') {
      assert(r.stopped <= 1)
      if (r.first === 'player') assert.deepEqual({ ...r, arm: 'shield' }, guard.get(key(r)))
    }
    if (name === 'base' && !['Tollkeeper', 'Gambit'].includes(r.plan)) {
      assert.deepEqual({ ...r, arm: 'live' }, control)
      repeated++
    }
    assert(r.answer <= r.turns)
    assert(r.round >= 3)
  }
  record(name, rows)
  if (full.includes(name)) record(name + '/focus', rows.filter(select))
}
assert.equal(repeated, 792)
assert.equal(Object.values(sets).flat().length, 9330)
const extra = get(out, 'stamina')
assert.equal(extra.length, 180)
for (const [label, control, n] of [
  ['stamina', sets.late, 135],
  ['freshStamina', sets.freshLate, 45],
]) {
  const window = control.filter((r) => ['Kiln', 'Molting', 'Marksman'].includes(r.plan))
  const earlier = map(window)
  const rows = extra.filter((r) => r.arm === label)
  assert.equal(rows.length, n)
  assert.deepEqual(new Set(rows.map(key)), new Set(earlier.keys()))
  for (const r of rows) {
    const before = earlier.get(key(r))
    for (const k of ['seed', 'draw', 'priority', 'first', 'plan', 'lead', 'threshold'])
      assert.equal(r[k], before[k])
    if (r.first === 'player') assert.equal(r.firstAP, before.firstAP)
    assert(!r.stopped)
  }
  record(label + '/control', window)
  record(label, rows)
}
console.table(table)
const impacts = []
for (const name of ['base', 'swap', 'lean', 'veil', 'varied', 'late']) {
  const openers = sets[name].filter((r) => select(r) && r.first === 'enemy0')
  assert.equal(openers.length, 291)
  for (const i of [0, 1]) {
    const hits = openers.flatMap((r) => r.hits.slice(i, i + 1))
    impacts.push({
      name,
      hit: i + 1,
      resolved: hits.length,
      defended: count(hits, 'defends'),
      lethal: count(hits, 'lethal'),
    })
  }
}
console.table(impacts)
console.log('All 9,510 fight records passed pairing, schedule and coverage checks.')
