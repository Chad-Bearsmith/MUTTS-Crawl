// Reopen at every type of decision and at intermediate positions along a
// real Journey. Continue from each decoded state until reaching the original end.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { playAction, restore, readReplay } from '../../src/journey/journey.ts'
import { currentState, encodeState, decodeState } from '../../src/journey/direct.ts'
const raw = readFileSync(process.argv[2], 'utf8')
const { data, ticks } = readReplay(raw)
const actions = data.history
let j = currentState(
  restore(JSON.stringify({ ...data, history: [], rules41From: undefined, economyFrom: undefined }))
)
const decisions = new Set()
let peak
let checks = 0,
  max = 0
function reopen() {
  const saved = encodeState(j)
  const loaded = decodeState(saved)
  assert.deepEqual(loaded, j)
  assert.ok(encodeState(loaded) === saved)
  j = loaded
  if (Buffer.byteLength(saved) > max) {
    max = Buffer.byteLength(saved)
    peak = {
      place: j.place,
      decision: j.battle?.next.title,
      entries: j.battle?.log.length,
      visits: j.visits,
    }
  }
  checks++
}
for (const [i, a] of actions.entries()) {
  const name = a.type === 'pick' ? a.type + ' ' + j.battle.next.title : a.type
  if (!decisions.has(name) || i % 32 === 0) reopen()
  decisions.add(name)
  j = playAction(j, a)
  assert.equal(j.history.length, 0)
}
reopen()
assert.deepEqual(j, currentState(restore(raw)), 'final state diverged from legacy replay')
console.log({
  actions: actions.length,
  ticks,
  checks,
  max,
  peak,
  final: Buffer.byteLength(encodeState(j)),
  decisions: [...decisions],
})
