// Check paired schedules, first-mover identity, untouched control results,
// opening action accounting, and the first hit played in the review.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { schedule } from './review12.mjs'
import { load, parties } from './review13.mjs'
const [root, prior] = process.argv.slice(2)
const read = (file) => JSON.parse(gunzipSync(readFileSync(file)))
const table = {},
  controls = new Map()
const firstWins = (r) => r.won === Number(r.first === 'player')
function record(key, rows) {
  const col = table[key] ?? {
    fights: 0,
    wins: 0,
    movedFirst: 0,
    secondActed: 0,
    secondWon: 0,
    pcActedSecond: 0,
    pcWonSecond: 0,
    reacted: 0,
    direct: 0,
    defended: 0,
    lethal: 0,
  }
  for (const r of rows) {
    const h = r.hits[0]
    col.fights++
    col.wins += r.won
    col.movedFirst += +(r.first === 'player')
    col.secondActed += r.answer
    col.secondWon += +!firstWins(r)
    if (r.first === 'enemy0') {
      col.pcActedSecond += r.answer
      col.pcWonSecond += r.won
    }
    col.reacted += +(r.react > 0)
    col.direct += +!!h
    col.defended += +!!h?.defends
    col.lethal += h?.lethal ?? 0
    assert(r.answer <= r.turns)
    assert(r.firstAP >= 0 && r.secondAP >= 0 && r.round >= 1)
    assert(r.hits.every((h) => h.opportunity && h.damage >= 0))
  }
  table[key] = col
}
const all = parties(root)
assert.equal(all.length, 52)
const scheduleA = schedule(3)
const byKey = (r) => [r.priority, r.seed, r.draw].join('/')
for (const file of all) {
  const { stats: s, seed } = load(file)
  if (s.band !== 200) continue
  assert(s.attempt <= 72)
  if (s.priority === 'mixed') continue
  const source = s.priority === 'health' ? 'duels' : 'stamina'
  const base = read(join(prior, source, seed + '-200.json.gz')).trials.filter((r) => r.arm === 'ceiling')
  for (const r of base) controls.set(byKey({ ...r, priority: s.priority }), r)
}
assert.equal(controls.size, 660)
const baseline = new Map(),
  support = new Map()
for (const arm of ['live', 'wide', 'single', 'innate', 'shield', 'lead', 'reserve']) {
  const path = join(root, arm)
  const files = readdirSync(path).filter((f) => f.endsWith('.gz'))
  assert.equal(files.length, 33)
  const visited = new Set()
  for (const file of files) {
    const rows = read(join(path, file))
    assert.deepEqual(
      rows.map((r) => r.draw),
      scheduleA
    )
    for (const r of rows) {
      assert.equal(r.arm, arm)
      assert.equal(r.band, 200)
      const key = byKey(r)
      assert(!visited.has(key))
      visited.add(key)
      if (arm === 'live') {
        baseline.set(key, r)
        if (r.priority !== 'mixed') {
          const old = controls.get(key)
          assert.deepEqual(
            [r.won, r.pcTurn, r.round, r.attacks, +(r.first === 'player')],
            [old.won, old.turn, old.round, old.attacks + old.enemyAttacks, old.pcFirst]
          )
        }
      }
      const b = baseline.get(key)
      assert.deepEqual([r.first, r.lead, r.plan, r.firstAP], [b.first, b.lead, b.plan, b.firstAP])
      if (arm === 'wide') assert(r.gap >= b.gap)
      if (arm === 'single') assert(r.stopped <= 2)
      if (arm === 'lead' || arm === 'reserve') assert(r.stopped <= 1)
      if (arm === 'shield') support.set(key, r)
      if (arm === 'reserve' && r.first === 'player')
        assert.deepEqual({ ...r, arm: 'shield' }, support.get(key))
      if (arm === 'live' && r.seed === 8 && r.priority === 'health' && r.draw === scheduleA[0]) {
        assert.equal(r.firstAP, 14)
        assert.deepEqual(
          r.hits.map((h) => [h.initial, h.support, h.opposition]),
          [
            [146, 175, 71],
            [154, 0, 0],
          ]
        )
      }
    }
    record(arm + '/' + rows[0].priority, rows)
    record(arm + '/all', rows)
  }
  assert.equal(visited.size, 990)
}
const earlier = join(root, 'earlier')
for (const file of readdirSync(earlier).filter((f) => f.endsWith('.gz'))) {
  const rows = read(join(earlier, file))
  assert.deepEqual(
    rows.map((r) => r.draw),
    schedule(1)
  )
  record('live/' + rows[0].band, rows)
}
for (const band of [100, 175]) assert.equal(table['live/' + band].fights, 190)
console.log('Wins and movedFirst refer to the player. Second refers to the side that lost Initiative.')
console.table(table)
const bossFirst = [...baseline.values()].filter((r) => r.first === 'enemy0')
console.log('Released Heroic Boss openings · resolved direct Attacks on the player')
console.table(
  [0, 1, 2].map((i) => {
    const hits = bossFirst.map((r) => r.hits[i]).filter(Boolean)
    return {
      attack: i + 1,
      resolved: hits.length,
      defended: hits.filter((h) => h.defends).length,
      cooldown: hits.filter((h) => h.opportunity === 'cooldown').length,
      spent: hits.filter((h) => h.opportunity === 'spent').length,
      damaged: hits.filter((h) => h.damage).length,
      defeated: hits.filter((h) => h.lethal).length,
    }
  })
)
