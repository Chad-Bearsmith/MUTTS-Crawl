import test from 'node:test'
import assert from 'node:assert/strict'
import { generateSkill } from '../src/rules/construction.ts'
import { session, stepSession } from '../src/rules/session.ts'
import { generateBuild } from '../src/rules/build.ts'
import { stepCombat, setup, combat, type Input } from '../src/rules/combat.ts'
import { decide } from '../src/rules/simulation.ts'
import { active, reduce } from '../src/rules/conditions.ts'
import { refresh, finishScene } from '../src/rules/runtime.ts'
import { quote } from '../src/rules/library.ts'
const flask = generateSkill(6, {
  name: 'Flask',
  purpose: 'Reward',
  points: 25,
  required: [
    'function.action',
    'effect.recover',
    'range.same-zone',
    'reward-unique.transferable',
    'unique.unerring',
    { id: 'reward.uses', n: 1 },
    'reward-restriction.no-improvement',
  ],
})
const lamp = generateSkill(6, {
  name: 'Lamp',
  purpose: 'Reward',
  points: 65,
  context: { transferable: ['Flask'] },
  required: [
    'function.passive',
    'boon.hidden',
    { id: 'reward-unique.attached-to-x', x: 'Flask' },
    'reward-restriction.no-improvement',
  ],
})
function rewards() {
  let s = session(generateBuild(14), 9)
  for (const skill of [flask, lamp]) s = stepSession(s, { type: 'awardSkill', skill })
  return s
}
test('Wealth & Rewards · transfer of a Skill and all Attached purchases preserves ownership and tracker state', () => {
  let s = rewards()
  const owner = 'player',
    child = 'player/Bell Wisp'
  const used = s.field[0].catalog.find((i) => i.purchase.name === 'Flask')!
  used.uses.count = 1
  const transfer: Parameters<typeof stepSession>[1] = {
    type: 'transfer',
    name: 'Flask',
    from: owner,
    to: child,
  }
  assert.throws(() => stepSession(s, { ...transfer, name: 'Lamp' }))
  assert.throws(() => stepSession(s, { type: 'endSession', train: [{ name: 'Flask' }] }))
  s = stepSession(s, transfer)
  assert.equal(s.build.skills.length, 6)
  assert.deepEqual(
    s.build.independent[0].skills.slice(-2).map((p) => p.name),
    ['Flask', 'Lamp']
  )
  assert.equal(s.field[1].catalog.find((i) => i.purchase.name === 'Flask')?.uses.count, 1)
  assert.ok(active(s.field[1].conditions).some((c) => c.origin === 'Lamp'))
  assert.ok(!active(s.field[0].conditions).some((c) => c.origin === 'Lamp'))
  assert.throws(() => stepSession(s, transfer))
})
test('Wealth & Rewards · either recipient or giver pays once, final use still resolves after losing both Skills', () => {
  const spec = { ...setup(14), player: rewards().build, surprise: ['player'] }
  let c = combat(spec)
  for (let i = 0; i < 7; i++) c = stepCombat(c, decide(c))
  const [from, to, enemy] = c.state.field
  const transfer: Input = { type: 'transfer', name: 'Flask', from: from.id, to: to.id, payer: to.id }
  assert.throws(() => stepCombat(c, { ...transfer, payer: enemy.id }))
  assert.throws(() => stepCombat(c, { ...transfer, to: enemy.id, payer: from.id }))
  const alt = stepCombat(c, transfer)
  assert.equal(alt.state.field[1].ap, 0)
  assert.equal(alt.state.field[0].ap, from.ap)
  c = stepCombat(c, { ...transfer, payer: from.id })
  assert.equal(c.state.field[0].ap, from.ap - 1)
  c.state.field[1].damage = 20
  c = stepCombat(c, { type: 'use', name: 'Flask', id: to.id, choice: { targets: [to.id], ownAP: 1 } })
  if (c.critical) c = stepCombat(c, decide(c))
  assert.equal(c.player.independent[0].skills.length, 1)
  assert.ok(!c.state.field[1].conditions.some((d) => d.origin === 'Lamp'))
  assert.ok(!c.state.field[1].catalog.some((i) => i.purchase.name === 'Flask'))
  c = stepCombat(c, { type: 'pass' })
  assert.equal(c.state.field[1].damage, 0)
})
test('No Reset · partially depleted Static Magnitude persists and exhaustion removes the Passive immediately', () => {
  const skill = generateSkill(1, {
    name: 'Mist',
    purpose: 'Reward',
    points: 50,
    required: ['function.passive', 'boon.hidden', 'reward-restriction.no-reset'],
  })
  const s = stepSession(session(generateBuild(0), 9), { type: 'awardSkill', skill })
  const u = s.field[0]
  reduce(u.conditions, 'Boon', 'Hidden', 3)
  finishScene(u)
  assert.equal(u.conditions.find((c) => c.origin === 'Mist')?.magnitude, 7)
  reduce(u.conditions, 'Boon', 'Hidden', 7)
  refresh(u)
  assert.ok(!u.catalog.some((i) => i.purchase.name === 'Mist'))
  const next = stepSession(s, { type: 'activeScene' })
  assert.ok(!next.build.skills.some((p) => p.name === 'Mist'))
})
test('Wealth & Rewards · award Wealth or add the absolute cost of a Tag to one purchase', () => {
  let s = session(generateBuild(0), 7)
  s = stepSession(s, { type: 'awardWealth', amount: 45 })
  assert.equal(s.wealth, 145)
  const tag = { id: 'restriction.cooldown-1' }
  s = stepSession(s, { type: 'awardTag', skill: { name: 'Starfall' }, tag })
  const p = s.build.skills[0]
  assert.equal(p.points, 100 + Math.abs(quote(tag)))
  assert.equal(p.total, 50 + 2 * Math.abs(quote(tag)))
  assert.equal(s.field[0].catalog.find((i) => i.purchase.name === 'Starfall')?.purchase.total, p.total)
})
