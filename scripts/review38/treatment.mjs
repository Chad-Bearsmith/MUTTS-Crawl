// Owner-only purchases, legal relief at every step, repeated draws and
// combined effects. A third draw here reuses the same defeat evidence
// deliberately. It is a stress case, not a simulated Journey history.
import assert from 'node:assert/strict'
import { party, relieve, takeConsequence } from '../../src/rules/party.ts'
import { generateBuild } from '../../src/rules/starters.ts'
import { design } from '../review37/design.mjs'
import { fight } from './sim.mjs'
import { proposal, options, preview } from './personal.mjs'
import { read } from './evidence.mjs'
const fold = +process.argv[2]
const list = read('review38/loss-' + fold)
const current = read('review38/v4-' + fold)
assert.equal(list.length, current.length)
for (const [i, r] of list.entries()) {
  const { ps, index, es, key, seed, events, policy } = r
  const b = generateBuild(ps, index)
  let state = party(b, seed)
  let flat = 0,
    repeats = 0
  const stack = []
  for (let j = 0; j < 3; j++) {
    const k = (seed + 3417 * j) >>> 0
    const q = proposal(state.build, k, events)
    assert.deepEqual(proposal(structuredClone(state.build), k, structuredClone(events)), q)
    const { p, family, copies } = q
    if (!j) assert.equal(current[i].binding, JSON.stringify(p.bindings))
    assert(!p.bindings.some((t) => t.id.startsWith('flaw.n-') || t.id === 'flaw.permanent'))
    assert.equal(p.points, 55)
    assert.equal(p.remainder, 0)
    assert(p.magnitude >= 6 && p.magnitude <= 10)
    assert.equal(p.fn, 'Flaw')
    assert(q.delta !== 0)
    if (copies) {
      assert(options(state.build, k, events).every((o) => o.copies > 0))
      repeats++
    }
    if (family === 'Scar') assert(!events.hits.includes(p.bindings.at(-1).x))
    const old = structuredClone(state.build)
    const prev = state.field.slice(1).map((u) => u.conditions)
    takeConsequence(state, p)
    assert.deepEqual(state.build.skills, old.skills.concat(p))
    assert.deepEqual(
      state.field.slice(1).map((u) => u.conditions),
      prev
    )
    assert.deepEqual(state.build.universal, b.universal)
    assert.deepEqual(state.build.independent, b.independent)
    assert.equal(state.wealth, 100)
    const quote = preview(state, p.name)
    assert.equal(quote.cost, 50)
    assert.equal(quote.remaining[0] - quote.remaining[1], 50)
    assert.deepEqual(quote.source, [p.magnitude, p.magnitude - 1])
    if (quote.net[0] === quote.net[1]) flat++
    assert.equal(preview(state, p.name, 'remove').cost, 550)
    assert.equal(preview(state, p.name, 'reward').cost, 0)
    assert.deepEqual(relieve(state, p.name).build, old)
    const tags = state.build.skills.filter((q) => q.fn === 'Flaw').map((q) => q.labels.at(-1))
    for (const [x, y] of [
      ['Reduce Hidden', 'Reduce Boon'],
      ['Amplify Immobile', 'Amplify Bane'],
    ])
      assert(!(tags.includes(x) && tags.includes(y)))
    if (!j) {
      let tx = state
      for (let m = p.magnitude; m > 5; m--) tx = relieve(tx, p.name, true)
      assert.equal(tx.build.skills.at(-1).magnitude, 5)
      assert.throws(() => relieve(tx, p.name, true))
      assert.equal(preview(tx, p.name, 'remove').cost, 550 - (p.magnitude - 5) * 50)
      assert.deepEqual(relieve(tx, p.name).build, b)
    }
    stack.push(p.name)
  }
  let trial
  if (i % 4 === 0)
    trial = [r.base[0], current[i].result[0].win, fight(state.build, design(es).build, key, policy).win]
  for (const name of stack) state = relieve(state, name)
  assert.deepEqual(state.build, b)
  console.log(JSON.stringify({ seed, policy, stack, repeats, flat, trial }))
}
