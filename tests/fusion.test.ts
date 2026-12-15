// Designer rulings on fusion, shops, Training and [Independent] purchases.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateBuild } from '../src/rules/build.ts'
import { generateSkill } from '../src/rules/construction.ts'
import { party, stepParty as step, fight, type Party } from '../src/rules/party.ts'
import { fusionQuote } from '../src/rules/progression.ts'
import { setup } from '../src/rules/combat.ts'
const primary = { name: 'Starfall' }
const secondary = { name: 'Moon' }
const fuse = { type: 'fuse' as const, primary, secondary }
function add(s: Party, points: number, required: string[] = ['function.passive', 'boon.hidden']) {
  return step(s, {
    type: 'awardSkill',
    skill: generateSkill(1, { name: secondary.name, points, purpose: 'Reward', required }),
  })
}
test('Fusion · round up, pay once by original primary BP, preserve marks and choose an Upgrade', () => {
  const s = add(party(generateBuild(0), 123), 101)
  s.marks = [primary, secondary]
  const cost = fusionQuote(s.build, primary, secondary)
  assert.deepEqual(cost.main, { cost: 50, points: 126, gain: 26 })
  const pending = step(s, fuse)
  assert.equal(pending.wealth, 50)
  assert.deepEqual(pending.marks, [primary])
  assert.equal(pending.pending!.die, undefined)
  assert.equal(pending.pending!.choices.length, 3)
  assert.deepEqual(step(s, JSON.parse(JSON.stringify(fuse))), pending)
  assert.throws(() => step(pending, fuse))
  assert.throws(() => step(pending, { type: 'townRest' }))
  assert.throws(() => fight(pending, setup(0), []))
  assert.throws(() => step(pending, { type: 'upgrade', add: 3 }))
  const next = step(pending, { type: 'upgrade' })
  assert.equal(next.build.skills[0].points, 126)
  assert.equal(next.build.skills[0].total, s.build.skills[0].total! + 26)
  assert.deepEqual(next.build.skills[0].bindings, s.build.skills[0].bindings)
  assert.ok(!next.build.skills.some((p) => p.name === 'Moon'))
  assert.ok(!next.field[0].conditions.some((c) => c.origin === 'Moon'))
  assert.deepEqual(next.marks, [primary])
  assert.equal(next.wealth, 50)
  assert.throws(() => step(next, fuse))
  for (const add of [0, 1, 2]) {
    const result = step(pending, { type: 'upgrade', add })
    const p = result.build.skills[0]
    assert.equal(p.points, 126)
    assert.equal(p.total, 126 - p.cost)
    assert.ok(p.labels.length === s.build.skills[0].labels.length + 1)
  }
  const reversed = step(step(s, { type: 'fuse', primary: secondary, secondary: primary }), {
    type: 'upgrade',
  })
  const passive = reversed.build.skills.find((p) => p.name === 'Moon')!
  assert.equal(passive.magnitude! * 5 + passive.remainder! + passive.cost, 126)
})
test('Fusion · no downgrade, no self-fusion, no orphaned costs, Universal Skills or Flaws', () => {
  const s = party(generateBuild(5), 22)
  assert.throws(() => step(s, { ...fuse, secondary: primary }))
  assert.throws(() => step(s, { ...fuse, secondary: { name: 'Health' } }))
  assert.throws(
    () => step(s, { ...fuse, secondary: { name: 'Glowseed' } }),
    /Missing dependency.*Spring Tide/
  )
  assert.throws(
    () => step({ ...s, wealth: 9 }, { ...fuse, secondary: { name: 'Reed Guard' } }),
    /Wealth/
  )
  assert.throws(
    () => step(s, { ...fuse, secondary: { name: 'Spring Tide' } }),
    /Missing dependency.*Cloud Step/
  )
  const high = add(s, 150)
  assert.throws(() => step(high, { ...fuse, primary: secondary, secondary: primary }), /increase/)
  const flaw = generateSkill(3, { purpose: 'Flaw', name: 'Moon', required: ['bane.blind'] })
  const b = generateBuild(0)
  b.skills.push(flaw)
  assert.throws(() => step(party(b, 4), fuse), /fusion/)
  assert.equal(s.wealth, 100)
  assert.equal(s.build.skills.length, 6)
})
test('Fusion · remove secondary Independent and its own Flaws and Skills with no BP refund', () => {
  const s = add(party(generateBuild(14), 43), 101, ['function.independent', 'independent.summon'])
  const child = { name: 'Bell Wisp' }
  const spell = { name: 'Tin Chorus', independent: 'Bell Wisp' }
  s.marks = [child, spell]
  assert.throws(() => step(s, { ...fuse, secondary: child }), /Independent/)
  assert.throws(() => step(s, { ...fuse, secondary: spell }), /owner/)
  const kept = step(step(s, { ...fuse, primary: child }), { type: 'upgrade' })
  assert.deepEqual(kept.build.independent, [s.build.independent[0]])
  assert.equal(kept.field[1].body!.points, 126)
  assert.equal(kept.field[1].threshold, kept.field[1].body!.total! * 3)
  const lost = step(step(s, { type: 'fuse', primary: secondary, secondary: child, pairs: [] }), {
    type: 'upgrade',
  })
  assert.deepEqual(lost.marks, [])
  assert.deepEqual(lost.build.independent, [s.build.independent[1]])
  assert.equal(lost.field.length, 2)
  assert.equal(lost.field[1].body!.name, 'Moon')
  assert.equal(lost.field[1].body!.points, 126)
  assert.equal(lost.wealth, 50)
  assert.equal(lost.build.skills.length, 6)
})
test('Fusion and sales · check Reward Tags on either ingredient, regardless of how obtained', () => {
  const s = party(generateBuild(0), 4)
  for (const extra of [
    'reward-restriction.no-improvement',
    'reward-unique.transferable',
    'reward.uses',
  ]) {
    const owned = add(s, 100, ['function.action', 'effect.recover', 'range.self', extra])
    assert.throws(() => step(owned, fuse), /fusion/)
    assert.throws(() => step(owned, { type: 'fuse', primary: secondary, secondary: primary }), /fusion/)
    const sale = { type: 'sell' as const, skill: secondary, price: 19 }
    const sold = step(owned, sale)
    assert.equal(sold.wealth, 119)
    assert.deepEqual(sold.build, s.build)
    assert.throws(() => step(sold, sale))
    assert.throws(() => step(owned, { ...sale, price: -1 }))
  }
})

test('Independent fusion · player pairs, full cost, separate Upgrades, remaining equipment and Flaws', () => {
  let s = party(generateBuild(0), 196, 34080)
  for (const [body, names] of [
    ['Pearl', ['Fog', 'Sun', 'Stone']],
    ['Ash', ['Soot', 'Ember', 'Snow']],
  ] as const) {
    const skill = generateSkill(3, {
      name: body,
      purpose: 'Reward',
      points: 300,
      required: ['function.independent', 'independent.summon'],
    })
    const skills = names.map((name, i) =>
      generateSkill(i, {
        name,
        points: 100,
        independent: true,
        required: ['function.action', 'damage.fire', 'range.any'],
      })
    )
    const flaw = generateSkill(3, {
      name: body + ' Flaw',
      points: 300,
      purpose: 'Flaw',
      independent: true,
      required: ['bane.blind'],
    })
    s = step(s, { type: 'awardSkill', skill, independent: { skills, flaws: [flaw] } })
  }
  const tool = generateSkill(4, {
    purpose: 'Reward',
    name: 'Tool',
    points: 100,
    required: [
      'function.action',
      'damage.fire',
      'range.any',
      'reward-unique.transferable',
      { id: 'reward.uses', n: 4 },
    ],
  })
  const gem = generateSkill(5, {
    purpose: 'Reward',
    name: 'Gem',
    points: 100,
    context: { transferable: ['Tool'] },
    required: ['function.passive', 'boon.hidden', { id: 'reward-unique.attached-to-x', x: 'Tool' }],
  })
  s = step(s, { type: 'awardSkill', skill: tool })
  s = step(s, { type: 'awardSkill', skill: gem })
  s = step(s, { type: 'transfer', name: 'Tool', from: 'player', to: 'player/Ash' })
  s.field[2].catalog.find((i) => i.purchase.name === 'Tool')!.uses.permanent = 2
  const primary = { name: 'Pearl' },
    secondary = { name: 'Ash' }
  const pairs = [
    { primary: 'Sun', secondary: 'Soot' },
    { primary: 'Fog', secondary: 'Snow' },
  ]
  const cmd = { type: 'fuse' as const, primary, secondary, pairs }
  const plan = fusionQuote(s.build, primary, secondary, pairs)
  assert.deepEqual(plan.lost, ['Ember'])
  assert.deepEqual(plan.flaws, ['Ash Flaw'])
  assert.deepEqual(plan.equipment, ['Tool'])
  assert.deepEqual(plan.attached, ['Gem'])
  assert.equal(plan.cost, 31250 + 50 + 50)
  assert.throws(() => step({ ...s, wealth: 31349 }, cmd), /Wealth/)
  assert.throws(() => step(s, { ...cmd, pairs: undefined }), /pairs/)
  for (const pair of [
    { primary: 'Fog', secondary: 'Soot' },
    { primary: 'Sun', secondary: 'Snow' },
    { primary: 'Fog', secondary: 'Tool' },
  ])
    assert.throws(() => step(s, { ...cmd, pairs: [pairs[0], pair] }))
  const start = step(s, cmd)
  assert.equal(start.wealth, 2730)
  assert.deepEqual(start.build.independent[0].flaws, s.build.independent[0].flaws)
  assert.equal(start.build.independent.length, 1)
  assert.equal(start.pending!.remaining?.length, 2)
  let current = start
  for (const [i, name] of ['Pearl', 'Sun', 'Fog'].entries()) {
    assert.equal(current.pending?.skill.name, name)
    assert.equal(current.pending?.choices.length, 3)
    assert.equal(current.pending?.die, undefined)
    assert.throws(() => step(current, { type: 'townRest' }))
    assert.throws(() => step(current, { type: 'upgrade', add: 3 }))
    current = step(current, { type: 'upgrade', add: i === 2 ? 1 : undefined })
  }
  assert.equal(current.pending, undefined)
  assert.equal(current.field[1].body?.points, 325)
  assert.equal(current.wealth, 2730)
  assert.deepEqual(
    current.build.independent[0].skills.map((p) => [p.name, p.points]),
    [
      ['Fog', 125],
      ['Sun', 125],
      ['Stone', 100],
      ['Tool', 100],
      ['Gem', 100],
    ]
  )
  assert.equal(current.field[1].catalog.find((i) => i.purchase.name === 'Tool')!.uses.permanent, 2)
  assert.ok(current.field[1].conditions.some((c) => c.origin === 'Gem'))
  assert.equal(fight(current, setup(7), []).combat.state.field.length, 3)
})

test('Upgrade and fusion · retain already bound Bane names, including nested Delayed effects', () => {
  for (const seed of [8, 59]) {
    const s = party(generateBuild(seed), seed)
    const trained = step(s, { type: 'training', train: [primary] })
    const rolled = step(trained, { type: 'improve', skill: primary })
    const upgraded = step(rolled, { type: 'upgrade', add: seed % 3 })
    const pending = step(upgraded, { type: 'fuse', primary, secondary: { name: 'Briar Echo' } })
    const final = step(pending, { type: 'upgrade' })
    assert.deepEqual(final.build.skills[0].bindings, upgraded.build.skills[0].bindings)
    assert.ok(final.build.skills[0].points > upgraded.build.skills[0].points)
  }
})
