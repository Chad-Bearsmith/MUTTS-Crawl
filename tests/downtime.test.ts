import { exampleBuild } from './workshop.ts'
// SRD 35 Damage & Defeat, Skill Advancement, Scenes & Downtime.
// Designer decisions for independent activities, Criticals and clear-only advancement.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, encode, restore, type Journey } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { price, stock, resale } from '../src/journey/goods.ts'
import { options } from '../src/dungeon/downtime.ts'
import { canRest, recoveryChoices } from '../src/dungeon/activityChoices.ts'
import { generateSkill } from '../src/rules/construction.ts'
import { party, stepParty } from '../src/rules/party.ts'
import { type Binding } from '../src/rules/library.ts'
import { clearBelfry, enterDungeon } from '../scripts/belfry.ts'
const begin = { type: 'beginCamp' } as const,
  end = { type: 'endCamp' } as const
const rest = { type: 'activity', actor: 'player' } as const
const cast = { ...rest, skill: 'Spring', targets: ['player'] }
function camp(required: (Binding | string)[] = [], damage = 20, rng = 65, points = 100) {
  let j = enterDungeon(journey(40, 0))
  // Isolate Recovery rolls from the rolled starter's Boost and Fortune.
  j.party.build = exampleBuild(14)
  j.party.build.skills.push(
    generateSkill(0, { name: 'Cover', points: 100, required: ['function.passive', 'boon.hidden'] })
  )
  if (required.length)
    j.party.build.skills.push(
      generateSkill(0, { name: 'Spring', points, required, context: { boons: ['Hidden'] } })
    )
  j.party = party(j.party.build, rng)
  j.party.field[0].damage = damage
  return advance(j, begin)
}
test('Belfry · three scenes follow the floor, never the room, with per-member activity locks', () => {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  let j = enterDungeon(journey(40, 0, undefined, true))
  for (let i = 0; i < 3; i++) {
    j = advance(j, begin)
    assert.throws(() => advance(j, begin))
    assert.throws(() => advance(j, { type: 'wait' }))
    assert.throws(() => advance(j, { type: 'useSite', index: 0 }))
    const rng = j.party.rng
    j = advance(j, { ...rest, actor: 'player/Flicker' })
    j = advance(j, rest)
    assert.equal(j.party.rng, rng)
    assert.deepEqual(j.party.marks, [])
    assert.throws(() => advance(j, rest))
    assert.deepEqual(restore(encode(j)), j)
    j = advance(j, end)
  }
  assert.throws(() => advance(j, begin))
  j = advance(j, { type: 'useSite', index: 0 })
  assert.ok(!j.training && !j.dungeon)
  j = enterDungeon(j)
  assert.equal(j.dungeon!.scenes, 0)
  assert.deepEqual(restore(encode(j)), j)
})
test('Rest · Critical Success marks the Universal pair, or the Independent body alone', () => {
  const j = camp()
  const u = j.party.field[0]
  const next = advance(j, rest)
  assert.equal(next.party.field[0].damage, 0)
  assert.deepEqual(next.party.marks, [{ name: 'Health' }, { name: 'Stamina' }])
  assert.equal(u.damage, 20)
  j.party.field[1].damage = j.party.field[1].threshold
  j.party.field[1].defeated = true
  const child = advance(j, { ...rest, actor: 'player/Bell Wisp' })
  assert.equal(child.party.field[1].damage, 0)
  assert.ok(!child.party.field[1].defeated)
  assert.deepEqual(child.party.marks, [{ name: 'Bell Wisp' }])
})
test('Rest · a Critical Failure offers Death or Consequence and preserves marks through retreat', () => {
  const j = camp([], 0, 43)
  j.party.field[0].damage = j.party.field[0].threshold - 1
  j.earnings = 13
  const fallen = advance(j, rest)
  assert.ok(fallen.camp?.offer)
  assert.throws(() => advance(fallen, end))
  const died = advance(fallen, { type: 'campDefeat', choice: 'death' })
  assert.ok(died.place === 'dead' && !died.dungeon)
  const saved = advance(fallen, { type: 'campDefeat', choice: 'consequence' })
  assert.ok(!saved.camp && !saved.dungeon && !saved.training)
  assert.equal(saved.party.wealth, 87)
  assert.equal(saved.place, 'town')
  assert.ok(saved.party.field[0].defeated)
  assert.ok(saved.party.build.skills.some((p) => p.name === fallen.camp?.offer?.name))
  const rested = advance(saved, { type: 'townRest' })
  assert.deepEqual(rested.party.marks, [{ name: 'Health' }, { name: 'Stamina' }])
  assert.ok(!rested.party.field[0].defeated)
})
test('Downtime · condition, range, Others and full-health gates apply before any roll', () => {
  const j = camp(
    ['function.action', 'effect.recover', 'restriction.others', 'restriction.if-wounded', 'range.any'],
    20,
    65,
    150
  )
  assert.deepEqual(options(j.party, 'player', 'Spring'), [])
  assert.throws(() => advance(j, cast))
  j.party.field[1].damage = 40
  const recovered = advance(j, { ...cast, targets: ['player/Bell Wisp'] })
  assert.deepEqual(
    recovered.party.field.map((u) => u.damage),
    [20, 0]
  )
  assert.equal(j.party.rng, recovered.party.rng)
  assert.deepEqual(recovered.party.marks, [])
  assert.throws(() => advance(recovered, rest))
  const other = camp(['function.action', 'effect.bolster', 'boon.regenerate', 'range.self'])
  assert.equal(advance(other, cast).party.field[0].damage, 0)
})
const charges = ['function.action', 'effect.recover', 'range.self', { id: 'restriction.charges', n: 2 }]
test('Downtime choices · Rest requires wounds, even with a reference-only condition', () => {
  const u = camp().party.field[0]
  assert.equal(canRest(u), true)
  u.damage = 0
  assert.equal(canRest(u), false)
  u.conditions.push({ kind: 'Bane', label: 'Fatigue', magnitude: 30, static: 30 })
  assert.equal(canRest(u), false)
  assert.equal(u.conditions.at(-1)?.magnitude, 30)
})
test('Recovery choices · only show doubling if it changes the pending outcome', () => {
  const pending = advance(camp(charges, 94, 65), cast)
  const before = structuredClone(pending)
  const preview = recoveryChoices(pending)
  assert.deepEqual(pending, before)
  assert.equal(preview.double?.[0].damage, 0)
  assert.equal(preview.advantage[0].damage, 10)
  const capped = advance(camp(charges, 20, 65), cast)
  assert.equal(recoveryChoices(capped).double, undefined)
  const chosen = advance(capped, { type: 'campCritical', choice: 'flair' })
  assert.equal(advance(chosen, end).party.field[0].mode, 1)
})
test('Charges · lock a Critical choice, double once, pay once, reject a healthy patient and reset per scene', () => {
  const j = camp(charges, 80, 65, 65)
  const pending = advance(j, cast)
  assert.equal(pending.camp?.critical?.die, 11)
  assert.throws(() => advance(pending, end))
  assert.throws(() => advance(pending, cast))
  const healed = advance(pending, { type: 'campCritical', choice: 'double' })
  assert.equal(healed.party.field[0].damage, 0)
  assert.deepEqual(healed.party.marks, [{ name: 'Spring' }])
  const uses = (s: Journey) =>
    s.party.field[0].catalog.find((i) => i.purchase.name === 'Spring')!.uses.count
  assert.equal(uses(healed), 1)
  assert.throws(() => advance(healed, cast))
  assert.equal(uses(advance(healed, end)), 0)
  const failed = advance(camp(charges, 100, 43, 65), cast)
  assert.equal(failed.party.field[0].mode, -1)
  assert.equal(failed.party.field[0].damage, 100)
  assert.deepEqual(failed.party.marks, [{ name: 'Spring' }])
  assert.throws(() => advance(failed, rest))
  const again = advance(failed, cast)
  assert.equal(uses(again), 2)
  assert.throws(() => advance(again, cast))
})
test('Passive Regenerate · recheck the current threshold at scene end and pay Activation', () => {
  const passive = ['function.passive', 'boon.regenerate']
  for (const damage of [5, 120]) {
    const j = camp([...passive, { id: 'restriction.over-n-10-wounded', n: 5 }], damage, 65, 130)
    assert.equal(advance(j, end).party.field[0].damage, damage === 5 ? 5 : 0)
  }
  const j = camp([
    ...passive,
    'unique.activated',
    { id: 'restriction.x-activation', x: { id: 'restriction.draining-n', n: 5 } },
  ])
  assert.equal(advance(j, end).party.field[0].damage, 20)
  const on = advance(j, { type: 'toggleRegen', actor: 'player', skill: 'Spring', enable: true })
  assert.equal(on.party.field[0].damage, 25)
  assert.equal(advance(on, end).party.field[0].damage, 0)
})
test('N Uses · a tonic needs a wound, spends exactly one use, never marks, and changes resale', () => {
  const j = advance(enterDungeon(advance(journey(0, 0), { type: 'buy', index: 1 })), begin)
  const name = stock(0, 0)[1].skill.name
  const a = { ...cast, skill: name }
  assert.throws(() => advance(j, a))
  j.party.field[0].damage = 10
  j.party.rng = 65
  const next = advance(advance(j, a), { type: 'campCritical', choice: 'double' })
  assert.deepEqual(next.party.marks, [])
  assert.equal(resale(next.party, { name }).remaining, 4)
  assert.equal(resale(next.party, { name }).price, 10)
  assert.equal(next.party.field[0].damage, 0)
  assert.throws(() => advance(next, a))
})
test('Wealth · progressive equipment pricing, and a single Universal fee and Improvement after clearing', () => {
  assert.deepEqual(
    [10, 25, 50, 100, 125, 150, 151, 200, 201].map(price),
    [20, 50, 100, 200, 450, 700, 750, 3200, 3450]
  )
  const j = clearBelfry(journey(4, 0, undefined, true))
  assert.throws(() => advance(j, { type: 'townRest' }))
  const train = [{ name: 'Stamina' }, { name: 'Health' }]
  assert.throws(() => advance(j, { type: 'training', train }))
  const next = advance(j, { type: 'training', train: train.slice(0, 1) })
  assert.equal(next.party.wealth, 130)
  assert.equal(next.party.marks.length, 2)
  const rolled = advance(next, { type: 'improve', skill: train[1] })
  assert.throws(() => advance(rolled, { type: 'improve', skill: train[0] }))
  const done = advance(rolled, { type: 'upgrade' })
  assert.equal(done.party.marks.length, 0)
  assert.deepEqual(restore(encode(done)), done)
  assert.throws(() => advance(done, { type: 'training', train: [] }))
  assert.throws(() => stepParty(j.party, { type: 'townRest', train } as never))
})
test('Recovery · Boon payment, delayed resolution, Draining and rolled Regenerate respect the same costs and roll', () => {
  const use = camp(
    [
      'function.action',
      'effect.recover',
      'range.self',
      { id: 'restriction.use-n-x', x: 'Hidden', n: 1 },
    ],
    100,
    65
  )
  const hidden = (s: typeof use) => s.party.field[0].conditions.find((c) => c.label === 'Hidden')!
  const result = advance(advance(use, cast), { type: 'campCritical', choice: 'flair' })
  assert.equal(hidden(result).magnitude, hidden(use).magnitude - 1)
  assert.equal(result.party.field[0].mode, 1)
  hidden(result).magnitude = 0
  assert.throws(() => advance(result, cast))
  const delayed = camp(
    [
      'function.action',
      'effect.recover',
      'range.self',
      { id: 'restriction.delayed-n', n: 2 },
      { id: 'restriction.charges', n: 7 },
    ],
    100,
    65
  )
  const later = advance(advance(delayed, cast), { type: 'campCritical', choice: 'free' })
  assert.equal(later.party.field[0].damage, 21)
  const drain = camp(
    [
      'function.action',
      'effect.recover',
      'range.any',
      'restriction.others',
      { id: 'restriction.draining-n', n: 3 },
    ],
    20,
    65
  )
  drain.party.field[1].damage = 45
  const paid = advance(advance(drain, { ...cast, targets: ['player/Bell Wisp'] }), {
    type: 'campCritical',
    choice: 'free',
  })
  assert.deepEqual(
    paid.party.field.map((u) => u.damage),
    [23, 18]
  )
  const regen = camp(
    [
      'function.action',
      'effect.bolster',
      'boon.regenerate',
      'range.self',
      { id: 'restriction.charges', n: 1 },
    ],
    100,
    65,
    65
  )
  const pulse = advance(advance(regen, cast), { type: 'campCritical', choice: 'free' })
  assert.equal(pulse.party.field[0].damage, 90)
  assert.equal(advance(pulse, end).party.field[0].damage, 90)
})
