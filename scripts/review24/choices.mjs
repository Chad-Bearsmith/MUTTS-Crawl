// Review only. Use normal purchase, validation and settlement without adding a save path.
import assert from 'node:assert/strict'
import { item } from '../../src/journey/goods.ts'
import { stepParty } from '../../src/rules/party.ts'
import { additionCost } from '../../src/rules/library.ts'
export const tags = {
  pair: { id: 'unique.n-targets', n: 2 },
  sweep: { id: 'unique.multitarget-n', n: 1 },
  blast: { id: 'unique.explosive-n', n: 1 },
}
export const modes = ['keep', ...Object.keys(tags), ...Object.keys(tags).map((k) => 'funded-' + k)]
export function insertChoice(s, tag) {
  const before = s.pending
  const index = Math.min(before.choices.length, 2)
  if (before.choices.some((t) => t.id === tag.id) || before.choices[index]?.id === 'unique.innate')
    throw Error('Occupied slot')
  const pending = structuredClone(before)
  pending.choices[index] = tag
  if (pending.exchanges) pending.exchanges[index] = null
  const candidate = { ...s, pending }
  const cmd = { type: 'upgrade', add: index }
  const after = stepParty(candidate, cmd)
  assert.equal(pending.choices.length, Math.min(before.choices.length + 1, 3))
  assert.deepEqual(pending.choices.slice(0, index), before.choices.slice(0, index))
  return { candidate, cmd, after }
}
export function trial({ j, earned }, mode) {
  const s = j.party
  const p = s.build.skills.find(
    (p) => p.fn === 'Action' && p.labels.includes('Attack') && !p.labels.includes('No Improvement')
  )
  const ref = { name: p.name }
  const e = earned.findLast((e) => e.skill.name === p.name && !e.skill.independent)
  const funded = mode.startsWith('funded-'),
    tag = tags[mode.replace('funded-', '')]
  assert(e && e.total + e.gain === p.total && e.chosen.add == null && e.chosen.remove == null)
  // A subsequent funded Tag (e.g. Undefendable on seed 56) stays in every arm.
  assert.equal(p.points - e.points - e.gain, p.cost - (e.points - e.total))
  assert(e.labels.every((l) => p.labels.includes(l)))
  const price = tag ? additionCost(p.bindings, tag) : 0
  let party
  if (funded) party = stepParty(s, { type: 'awardTag', skill: ref, tag })
  else {
    // Reopen only the last earned BP-only Improvement. Hold the later route, injuries,
    // purchases and spawn draws fixed. This is a counterfactual, never a player save.
    const before = structuredClone(s),
      old = item(before, ref)
    old.points -= e.gain
    old.total = e.total
    before.pending = { skill: ref, gain: e.gain, choices: e.choices, exchanges: e.exchanges }
    party = tag ? insertChoice(before, tag).after : stepParty(before, { type: 'upgrade' })
  }
  const after = item(party, ref)
  assert.equal(after.points, p.points + (funded ? price : 0))
  assert.equal(after.total, p.total - (funded ? 0 : price))
  assert.deepEqual(
    after.labels.filter((l) => !['2 Targets', 'Multitarget 1', 'Explosive 1'].includes(l)),
    p.labels
  )
  return { party, skill: p.name, total: after.total, paid: price, bp: after.points, gain: e.gain }
}
