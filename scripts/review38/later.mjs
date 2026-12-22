// A newly acquired healing Skill can interact with an accepted Flaw.
// Check the actual standard prize and a weaker controlled pulse.
import assert from 'node:assert/strict'
import { generateBuild } from '../../src/rules/starters.ts'
import { party, takeConsequence, stepParty } from '../../src/rules/party.ts'
import { prize } from '../../src/journey/prizes.ts'
import { beginTurn, refresh } from '../../src/rules/runtime.ts'
import { compile } from '../../src/rules/construction.ts'
import { read } from './evidence.mjs'
import { proposal, options } from './personal.mjs'
const row = read('review38/loss-0').find((t) => t.seed === 409886167)
const b = generateBuild(row.ps, row.index)
const { family } = proposal(b, row.seed, row.events)
assert.equal(family, 'Recovery')
const s = party(b, 13)
const weak = {
  type: 'awardSkill',
  skill: compile('Weak Spring', 75, [{ id: 'function.passive' }, { id: 'boon.regenerate' }], {
    purpose: 'Reward',
  }),
}
function pulse(award, version, ratio) {
  const t = structuredClone(s)
  if (version) takeConsequence(t, proposal(b, row.seed, row.events, version).p)
  const gained = stepParty(t, award)
  assert(!options(gained.build, row.seed, row.events).some((t) => t.family === 'Recovery'))
  const u = gained.field[0]
  u.damage = Math.floor(u.threshold * ratio)
  refresh(u)
  const d = u.damage
  beginTurn(u, 1)
  return d - u.damage
}
let award
for (let n = 0; n < 400; n++) {
  const q = prize(s, n, 100, false)
  if (q.skill.fn === 'Passive' && q.skill.labels.includes('Regenerate')) {
    award = q
    break
  }
}
assert(award)
const report = [award, weak].map((q) => {
  const pair = (ratio) => [0, 3, 4, 5].map((v) => pulse(q, v, ratio))
  const half = pair(0.5),
    critical = pair(0.96)
  assert.deepEqual(half, [half[0], Math.max(0, half[0] - 7), half[0], half[0]])
  assert(critical.every((m) => m === critical[0]))
  return { name: q.skill.name, mag: q.skill.magnitude, half, critical }
})
console.log(JSON.stringify(report))
