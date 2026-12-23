// Check actual Upgrade offers and cost recalculation for every starting Move guard.
// The comparison arm uses the same allowed Tags at exactly the same BP.
import assert from 'node:assert/strict'
import { fixture, players } from '../review27/fixtures.mjs'
import { party, stepParty } from '../../src/rules/party.ts'
import { kitContext } from '../../src/rules/earnedBindings.ts'
import { useful } from '../../src/rules/opportunities.ts'
const guard = (b) => b.skills.find((p) => p.fn === 'Reaction' && p.labels.includes('Defend'))
let n = 0
for (const [i, player] of players.entries()) {
  const b = fixture(i, 100),
    original = guard(b)
  if (!original?.labels.includes('Move')) continue
  const skill = { name: original.name }
  const start = {
    ...party(b, 0),
    live: true,
    expandedTags: true,
    mandatoryTags: true,
    progressiveEnemies: true,
    variedFlaws: true,
    partners: 'adaptive',
    phase: 'improve',
    marks: [skill],
  }
  let offered = false
  for (let k = 1; k <= 400; k++) {
    const rng = Math.imul(k, 0x9e3779b9) >>> 0
    const m = stepParty({ ...start, rng }, { type: 'improve', skill })
    const add = m.pending.choices.findIndex((t) => t.id === 'restriction.automatic')
    if (add === -1) continue
    const done = stepParty(m, { type: 'upgrade', add })
    const updated = guard(done.build)
    assert(updated.labels.includes('Automatic') && updated.labels.includes('Move'))
    assert.equal(updated.cost, original.cost - 10)
    assert.equal(updated.total, original.total + 10 + m.pending.gain)
    const rest = updated.bindings.filter((b) => b.id !== 'effect.move')
    assert(useful(kitContext(done, skill, updated), rest, { id: 'effect.move' }))
    console.log(player.plan, updated.name, rng)
    offered = true
    n++
    break
  }
  assert(offered, original.name)
}
assert.equal(n, 24)
