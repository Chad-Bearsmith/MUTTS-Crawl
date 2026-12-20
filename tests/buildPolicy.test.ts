import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile } from '../src/rules/construction.ts'
import { generateBuild } from '../src/rules/build.ts'
import { checkDistinctChoices, hasDamagePlan } from '../src/rules/buildPolicy.ts'
import { checkDefaultStarter } from '../src/rules/packages.ts'

const attack = (name: string, ...parts: string[]) =>
  compile(
    name,
    100,
    ['function.action', 'effect.attack', 'damage.fire', ...parts].map((id) => ({ id }))
  )

test('Build Design Guide · one Attack with two Damage choices and a moving guard needs no Any', () => {
  const sample = generateBuild(11)
  const skills = [
    attack(
      'Twin light',
      'damage.cold',
      'range.distance-1',
      'range.distance-2',
      'restriction.cooldown-1'
    ),
    compile(
      'Sidestep',
      100,
      [
        'function.reaction',
        'trigger.on-attack',
        'opposition.defend',
        'effect.move',
        'restriction.reactive',
        'range.self-only',
        'unique.innate',
      ].map((id) => ({ id }))
    ),
    compile('Tend', 100, [{ id: 'function.action' }, { id: 'effect.recover' }, { id: 'range.self' }]),
    compile('Pace', 100, [{ id: 'function.action' }, { id: 'effect.move' }, { id: 'range.self' }]),
    compile('Balance', 100, [{ id: 'function.passive' }, { id: 'boon.boost' }]),
    compile('Shelter', 100, [
      { id: 'function.passive' },
      { id: 'boon.regenerate' },
      { id: 'restriction.if-wounded' },
    ]),
  ]
  const b = { ...sample, skills, independent: [] }
  const before = structuredClone(b)
  checkDefaultStarter(b)
  assert.equal(hasDamagePlan(b, 'enemy'), true)
  assert.deepEqual(b, before)
})

test('Build Design Guide · the whole kit must keep a route after injury and after charges run out', () => {
  const b = generateBuild(3)
  const opening = attack('Open', 'range.any', 'restriction.if-not-wounded')
  const late = attack('Finish', 'range.distance-1', 'restriction.if-wounded')
  assert.ok(!hasDamagePlan({ ...b, skills: [opening] }, 'player'))
  assert.ok(!hasDamagePlan({ ...b, skills: [late] }, 'enemy'))
  assert.ok(hasDamagePlan({ ...b, skills: [opening, late] }, 'player'))
  const limited = compile('Last match', 100, [
    ...attack('Match', 'range.any').bindings,
    { id: 'restriction.charges', n: 3 },
  ])
  assert.ok(!hasDamagePlan({ ...b, skills: [limited] }, 'player'))
  const touch = attack('Embrace', 'range.same-zone')
  assert.ok(hasDamagePlan({ ...b, skills: [touch] }, 'player'))
  assert.ok(!hasDamagePlan({ ...b, skills: [touch] }, 'enemy'))
})

test('Build Design Guide · collapse Damage-only alternatives and retain a distinct payoff', () => {
  const base = generateBuild(9)
  const a = attack('Spark', 'range.any')
  const b = compile('Frost', 100, [
    { id: 'function.action' },
    { id: 'effect.attack' },
    { id: 'damage.cold' },
    { id: 'range.any' },
  ])
  assert.throws(() => checkDistinctChoices({ ...base, skills: [a, b] }), /Damage-only/)
  const finisher = attack('Shatter', 'bane.blind', 'range.distance-1', 'restriction.if-target-wounded')
  assert.doesNotThrow(() => checkDistinctChoices({ ...base, skills: [a, finisher] }))
})

test('Changing only the Compel phrase buys no new tactical choice', () => {
  const order = (x: string) =>
    compile(x, 100, [...attack('Call', 'range.any').bindings, { id: 'bane.compel-x', x }])
  const a = order('Shiver'),
    b = order('Bow')
  assert.throws(() => checkDistinctChoices({ ...generateBuild(13), skills: [a, b] }), /Duplicate/)
  assert.throws(
    () => compile('Twice', 100, [...a.bindings, { id: 'bane.compel-x', x: 'Bow' }]),
    /Repeated Tag/
  )
})

test('Zone attacks count only when the owner can declare the required Zones', () => {
  const base = generateBuild(21)
  for (const id of ['unique.explosive-n', 'unique.multitarget-n']) {
    const blast = compile('Steam Vent', 100, [
      ...attack('Vent', 'range.distance-1', 'range.distance-2').bindings,
      { id, n: 2 },
    ])
    assert(hasDamagePlan({ ...base, skills: [blast] }, 'enemy'))
    const invalid = compile('Short Vent', 100, [
      ...attack('Vent', 'range.distance-1').bindings,
      { id, n: 2 },
    ])
    assert.equal(hasDamagePlan({ ...base, skills: [invalid] }, 'enemy'), false)
  }
})
