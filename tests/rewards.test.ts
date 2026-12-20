import { exampleBuild, exampleSetup } from './workshop.ts'
import { rollUniversal, payMovement } from '../src/rules/rounds.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { generateSkill, compile } from '../src/rules/construction.ts'
import { party, stepParty, rollReward } from '../src/rules/party.ts'
import { stepCombat, combat, type Input } from '../src/rules/combat.ts'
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
  let s = party(exampleBuild(14), 9)
  for (const skill of [flask, lamp]) s = stepParty(s, { type: 'awardSkill', skill })
  return s
}
test('Wealth & Rewards · transfer of a Skill and all Attached purchases preserves ownership and tracker state', () => {
  let s = rewards()
  const owner = 'player',
    child = 'player/Bell Wisp'
  const used = s.field[0].catalog.find((i) => i.purchase.name === 'Flask')!
  used.uses.count = 1
  const transfer: Parameters<typeof stepParty>[1] = {
    type: 'transfer',
    name: 'Flask',
    from: owner,
    to: child,
  }
  assert.throws(() => stepParty(s, { ...transfer, name: 'Lamp' }))
  assert.throws(() => stepParty(s, { type: 'training', train: [{ name: 'Flask' }] }))
  s = stepParty(s, transfer)
  assert.equal(s.build.skills.length, 6)
  assert.deepEqual(
    s.build.independent[0].skills.slice(-2).map((p) => p.name),
    ['Flask', 'Lamp']
  )
  assert.equal(s.field[1].catalog.find((i) => i.purchase.name === 'Flask')?.uses.count, 1)
  assert.ok(active(s.field[1].conditions).some((c) => c.origin === 'Lamp'))
  assert.ok(!active(s.field[0].conditions).some((c) => c.origin === 'Lamp'))
  assert.throws(() => stepParty(s, transfer))
})
test('Wealth & Rewards · either recipient or giver pays once, final use still resolves after losing both Skills', () => {
  const spec = { ...exampleSetup(14), player: rewards().build, surprise: ['player'] }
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
  const s = stepParty(party(exampleBuild(0), 9), { type: 'awardSkill', skill })
  const u = s.field[0]
  reduce(u.conditions, 'Boon', 'Hidden', 3)
  finishScene(u)
  assert.equal(u.conditions.find((c) => c.origin === 'Mist')?.magnitude, 7)
  reduce(u.conditions, 'Boon', 'Hidden', 7)
  refresh(u)
  assert.ok(!u.catalog.some((i) => i.purchase.name === 'Mist'))
  const next = stepParty(s, { type: 'activeScene' })
  assert.ok(!next.build.skills.some((p) => p.name === 'Mist'))
})
test('Wealth & Rewards · award Wealth or add the absolute cost of a Tag to one purchase', () => {
  let s = party(exampleBuild(0), 7)
  s = stepParty(s, { type: 'awardWealth', amount: 45 })
  assert.equal(s.wealth, 145)
  const tag = { id: 'restriction.cooldown-1' }
  s = stepParty(s, { type: 'awardTag', skill: { name: 'Starfall' }, tag })
  const p = s.build.skills[0]
  assert.equal(p.points, 100 + Math.abs(quote(tag)))
  assert.equal(p.total, 50 + 2 * Math.abs(quote(tag)))
  assert.equal(s.field[0].catalog.find((i) => i.purchase.name === 'Starfall')?.purchase.total, p.total)
})

test('Shared, Shared Only and Attached To · transfer updates both parties and preserves owner use history', () => {
  const spec = exampleSetup(14)
  const shared = generateSkill(4, {
    name: 'Pearl',
    purpose: 'Reward',
    points: 200,
    context: { independents: ['Bell Wisp'] },
    required: [
      'function.action',
      'effect.recover',
      'range.self',
      'unique.shared',
      'reward-unique.transferable',
      'reward-restriction.no-improvement',
      { id: 'reward.uses', n: 4 },
    ],
  })
  const held = generateSkill(5, {
    name: 'Lantern',
    purpose: 'Reward',
    points: 150,
    context: { independents: ['Bell Wisp'], transferable: ['Pearl'] },
    required: [
      'function.passive',
      'boon.hidden',
      'unique.shared-only',
      { id: 'reward-unique.attached-to-x', x: 'Pearl' },
      'reward-restriction.no-improvement',
    ],
  })
  spec.enemies[0].build = exampleBuild(14)
  spec.player.skills.push(shared, held)
  const c = combat(spec)
  const [owner, child, other, peer] = c.state.field
  const has = (u: typeof owner, name: string) => u.catalog.some((i) => i.purchase.name === name)
  assert.ok(!has(owner, 'Lantern') && has(child, 'Lantern'))
  owner.catalog.find((i) => i.purchase.name === 'Pearl')!.uses.permanent = 2
  c.stage = 'turn'
  c.state.time.active = owner.id
  c.state.time.round = 3
  c.state.time.turn = 1
  c.state.ended = false
  owner.zone = other.zone = child.zone = 2
  owner.ap = 2
  const give = {
    type: 'transfer' as const,
    from: owner.id,
    to: other.id,
    name: 'Pearl',
    payer: owner.id,
  }
  assert.throws(() => stepCombat(c, { ...give, to: child.id }), /Shared|Conflicting/)
  const d = stepCombat(c, give)
  const [p, a, e, b] = d.state.field
  assert.ok(!has(p, 'Pearl') && !has(a, 'Pearl') && !has(a, 'Lantern'))
  assert.equal(e.catalog.find((i) => i.purchase.name === 'Pearl')!.uses.permanent, 2)
  assert.ok(!has(e, 'Lantern') && has(b, 'Lantern') && has(b, 'Pearl'))
  assert.ok(!a.conditions.some((c) => c.origin === 'Lantern'))
  assert.ok(active(b.conditions).some((c) => c.origin === 'Lantern'))
  assert.ok(!d.player.skills.some((p) => ['Pearl', 'Lantern'].includes(p.name)))
  assert.ok(!has(peer, 'Pearl'))
})

test('Independent Reward · No Improvement also applies to the body’s Health roll', () => {
  const skill = generateSkill(9, {
    name: 'Bell',
    points: 150,
    purpose: 'Reward',
    required: ['function.independent', 'reward-independent.no-improvement', 'independent.stationary'],
  })
  const s = stepParty(party(exampleBuild(0), 0), { type: 'awardSkill', skill })
  assert.throws(() => stepParty(s, { type: 'training', train: [{ name: 'Bell' }] }), /Ineligible/)
  const child = s.field[1]
  rollUniversal(child, 'Health', 11)
  assert.deepEqual(child.marks, [])
  child.zone = s.field[0].zone = 1
  s.field[0].ap = 1
  assert.throws(() => payMovement(child, 2, s.field[0]), /movement/)
  assert.equal(s.field[0].ap, 1)
})

test('N Uses and Shared · an exhausted inherited copy stays lost across party rebuilds', () => {
  const p = generateSkill(13, {
    name: 'Tonic',
    points: 150,
    purpose: 'Reward',
    context: { independents: ['Bell Wisp'] },
    required: [
      'function.action',
      'effect.recover',
      'range.self',
      'unique.shared',
      { id: 'reward.uses', n: 1 },
    ],
  })
  let s = stepParty(party(exampleBuild(14), 1), { type: 'awardSkill', skill: p })
  const child = s.field[1]
  child.catalog.find((i) => i.purchase.name === p.name)!.uses.permanent++
  refresh(child)
  s = stepParty(s, { type: 'awardSkill', skill: flask })
  const field = combat({ ...exampleSetup(14), player: s.build }, s.field).state.field
  assert.ok(!field[1].catalog.some((i) => i.purchase.name === p.name))
  assert.ok(field[0].catalog.some((i) => i.purchase.name === p.name))
})

test('Crawl shops · buy Transferable equipment, charge once, preserve No Improvement', () => {
  const s = party(exampleBuild(14), 113, 55)
  const skill = generateSkill(4, {
    name: 'Moonlight',
    points: 100,
    purpose: 'Reward',
    required: ['function.passive', 'boon.hidden', 'reward-unique.transferable'],
  })
  const buy = { type: 'buyEquipment' as const, skill, price: 30 }
  const reward = generateSkill(3, {
    name: 'Crest',
    purpose: 'Reward',
    required: ['function.passive', 'boon.hidden'],
  })
  assert.throws(() => stepParty(s, { ...buy, skill: reward }), /Transferable/)
  for (const price of [0, 0.5, -1, 56, Infinity]) assert.throws(() => stepParty(s, { ...buy, price }))
  const paid = stepParty(s, buy)
  assert.equal(paid.wealth, 25)
  assert.ok(paid.field[0].conditions.some((c) => c.origin === 'Moonlight'))
  assert.throws(() => stepParty(paid, { ...buy, price: 1 }), /Duplicate/)
  assert.throws(
    () => stepParty(paid, { type: 'training', train: [{ name: 'Moonlight' }] }),
    /Ineligible/
  )
  const moved = stepParty(paid, {
    type: 'transfer',
    name: 'Moonlight',
    from: 'player',
    to: 'player/Bell Wisp',
  })
  assert.ok(moved.field[1].conditions.some((c) => c.origin === 'Moonlight'))
  assert.equal(moved.wealth, 25)
})

test('Equipment sales · a lost Transferable takes attachments with it and cannot sell twice', () => {
  const s = rewards()
  const sale = { type: 'sell' as const, skill: { name: 'Flask' }, price: 11 }
  assert.throws(() => stepParty(s, { ...sale, skill: { name: 'Lamp' } }))
  const next = stepParty(s, sale)
  assert.equal(next.wealth, s.wealth + 11)
  assert.ok(!next.build.skills.some((p) => ['Flask', 'Lamp'].includes(p.name)))
  assert.throws(() => stepParty(next, sale))
})

test('Crawl Rewards · only explicitly rare slots roll a new Skill, independently of the party RNG', () => {
  const initial = party(exampleBuild(0), 7)
  const ordinary = [{ type: 'awardWealth' as const, amount: 7 }]
  const rare = { oneIn: 20, award: { type: 'awardSkill' as const, skill: flask } }
  let count = 0
  for (let seed = 0; seed < 500; seed++) {
    assert.equal(rollReward(seed, ordinary).type, 'awardWealth')
    const command = rollReward(seed, ordinary, rare)
    assert.deepEqual(command, rollReward(seed, ordinary, rare))
    if (command.type === 'awardSkill') count++
    const awarded = stepParty(initial, command)
    assert.equal(awarded.rng, initial.rng)
    assert.equal(awarded.build.skills.length, 6 + Number(command.type === 'awardSkill'))
  }
  assert.ok(count > 0 && count < 50)
  assert.throws(() => rollReward(7, ordinary, { ...rare, oneIn: 1 }))
})

test('Designer ruling · every N Uses Reward includes No Improvement exactly once, even without Transferable', () => {
  for (let n = 1; n <= 10; n++) {
    const skill = generateSkill(7, {
      purpose: 'Reward',
      name: 'Berry',
      points: 80,
      required: ['function.action', 'range.self', 'effect.recover', { id: 'reward.uses', n }],
    })
    assert.equal(skill.labels.filter((t) => t === 'No Improvement').length, 1)
    const missing = skill.bindings.filter((b) => b.id !== 'reward-restriction.no-improvement')
    assert.throws(
      () => compile(skill.name, skill.points, missing, { purpose: 'Reward' }),
      /No Improvement/
    )
    const initial = party(exampleBuild(0), 5)
    assert.throws(
      () => stepParty(initial, { type: 'awardSkill', skill: { ...skill, bindings: missing } }),
      /No Improvement/
    )
    const granted = stepParty(initial, { type: 'awardSkill', skill })
    assert.throws(
      () => stepParty(granted, { type: 'training', train: [{ name: 'Berry' }] }),
      /Ineligible/
    )
  }
  assert.equal(flask.labels.filter((t) => t === 'No Improvement').length, 1)
})
