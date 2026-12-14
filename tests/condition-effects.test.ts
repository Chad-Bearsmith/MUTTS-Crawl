import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conditions } from '../src/rules/library.ts'
import {
  active,
  adjustment,
  apply,
  advance,
  priorities,
  rollEffects,
  move,
  reduce,
  startPulses,
  type Condition,
} from '../src/rules/conditions.ts'
import { canInitiate, costOfUse, payUse } from '../src/rules/declaration.ts'
import { occupy } from '../src/rules/effects.ts'

// Check observable changes against known values independently of the
// Skill generation and condition installation cases in runtime.test.ts.
test('SRD 33 Banes & Boons · a mechanical effect or explicit Z dependency for every published ID', () => {
  const used = new Set<string>()
  function condition(kind: Condition['kind'], label: string, x?: string): Condition {
    const row = conditions.find((t) => t.kind === kind && t.label === label)
    assert.ok(row, label)
    used.add(row.id)
    return { kind, label, x, magnitude: 5 }
  }
  const bane = (label: string, x?: string) => condition('Bane', label, x)
  const boon = (label: string, x?: string) => condition('Boon', label, x)
  const delta = (c: Condition, labels: string[] = [], other = false, initiative = false) =>
    rollEffects([c], labels, other, initiative).delta
  assert.equal(delta(bane('Blind'), [], true), -5)
  assert.equal(delta(bane('Blind')), 0)
  assert.equal(delta(bane('Hinder')), -5)
  assert.equal(delta(boon('Boost')), 5)
  for (const [c, n] of [
    [bane('Hinder X', 'Fire'), -5],
    [boon('Boost X', 'Fire'), 5],
  ] as const) {
    assert.equal(delta(c, ['Fire']), n)
    assert.equal(delta(c, ['Cold']), 0)
  }
  assert.equal(delta(boon('Boost Initiative'), ['Stamina'], false, true), 5)
  assert.equal(delta(bane('Hinder Initiative'), ['Stamina'], false, true), -5)
  assert.equal(delta(bane('Fatigue')), -5)
  for (const b of [bane('Misfortune'), bane('Misfortune X', 'Fire')])
    assert.equal(rollEffects([b], ['Fire'], false).misfortune.length, 1)
  for (const b of [boon('Fortune'), boon('Fortune X', 'Fire')])
    assert.equal(rollEffects([b], ['Fire'], false).fortune.length, 1)
  const status = [bane('Disable X', 'Echo')]
  assert.ok(rollEffects(status, ['Echo'], false).disabled)
  advance(status, 'endTurn')
  assert.equal(status[0].magnitude, 4)
  for (const c of [bane('Controlled by X', 'A'), bane('Compel X', 'Move')]) {
    assert.deepEqual(priorities([c], c.label as 'Controlled by X' | 'Compel X'), [c.x])
    advance([c], c.x === 'A' ? 'forced' : 'comply')
    assert.equal(c.magnitude, 4)
  }
  const stuck = bane('Immobile')
  assert.equal(move([stuck], -2), 0)
  assert.equal(stuck.magnitude, 3)
  const erased = [boon('Hidden')]
  apply(erased, bane('Erase X', 'Hidden'))
  assert.equal(active(erased).length, 0)
  const frozen = [boon('Hidden'), bane('Inactivate X', 'Hidden')]
  reduce(frozen, 'Boon', 'Hidden', 5)
  assert.equal(frozen[0].magnitude, 5)
  assert.equal(adjustment(frozen, 'Other', 'Move', false), 0)
  assert.equal(adjustment([boon('Hidden')], 'Other', 'Move', false), -5)
  assert.equal(adjustment([boon('Hidden')], 'Other', 'Move', true), 0)
  for (const [tag, kind, x, expected] of [
    [bane('Amplify Bane'), 'Bane', 'Blind', 5],
    [boon('Reduce Bane'), 'Bane', 'Blind', -5],
    [bane('Amplify X', 'Cold'), 'Damage', 'Cold', 5],
    [boon('Reduce X', 'Cold'), 'Damage', 'Cold', -5],
    [boon('Amplify Boon'), 'Boon', 'Boost', 5],
    [bane('Reduce Boon'), 'Boon', 'Boost', -5],
    [boon('Amplify X', 'Boost'), 'Boon', 'Boost', 5],
    [bane('Reduce X', 'Boost'), 'Boon', 'Boost', -5],
    [boon('Amplify Recover'), 'Recover', 'Recover', 5],
    [bane('Reduce Recover'), 'Recover', 'Recover', -5],
  ] as const) {
    assert.equal(adjustment([tag], kind, x, false), expected)
    assert.equal(adjustment([tag], kind, x, false, true), Math.max(0, expected))
  }
  for (const kind of ['Bane', 'Boon'] as const) {
    const name = kind === 'Bane' ? 'Blind' : 'Hidden'
    const amplify = kind === 'Bane' ? boon : bane,
      lower = kind === 'Bane' ? bane : boon
    for (const [fn, n] of [
      [amplify, 5],
      [lower, -5],
    ] as const) {
      const prefix = n > 0 ? 'Amplify ' : 'Reduce '
      for (const tag of [fn(prefix + 'Remove ' + kind), fn(prefix + 'Remove X', name)]) {
        assert.equal(adjustment([tag], 'Remove', 'Remove', false, false, { kind, name }), n)
      }
    }
    const incoming = kind === 'Bane' ? bane : boon,
      opposite = kind === 'Bane' ? boon : bane
    for (const [modifier, n] of [
      [incoming('Amplify Environmental ' + kind), 10],
      [opposite('Reduce Environmental ' + kind), 0],
    ] as const) {
      const inside = occupy([modifier], 1, [
        { effects: [incoming(name)], zones: [1], interactable: false },
      ])
      assert.equal(inside.find((t) => t.environment)?.magnitude ?? 0, n)
    }
  }
  for (const [mod, n] of [
    [bane('Amplify Fatigue'), 10],
    [boon('Reduce Fatigue'), 0],
  ] as const) {
    const all = [mod]
    apply(all, bane('Fatigue'))
    assert.equal(active(all).find((t) => t.label === 'Fatigue')?.magnitude ?? 0, n)
  }
  for (const c of [bane('Recurring X', 'Cold'), boon('Regenerate')]) {
    const all: Condition[] = []
    const initial = apply(all, c)
    assert.equal(initial[0].effect, c.kind === 'Boon' ? 'Recover' : 'Damage')
    assert.equal(initial[0].degrees, 5)
    assert.deepEqual(startPulses(all), initial)
  }
  const actor = {
    id: 'A',
    allied: true,
    zone: 1,
    damage: 0,
    threshold: 60,
    defeated: false,
    conditions: [bane('Z', 'Ash'), boon('Z', 'Spark')],
  }
  assert.equal(rollEffects(actor.conditions, [], false).delta, 0)
  assert.ok(canInitiate([{ id: 'restriction.if-x', x: 'Ash' }], actor, [actor]))
  const uses = { free: 0, permanent: 0, count: 0 }
  const cost = costOfUse([{ id: 'restriction.use-n-x', n: 2, x: 'Spark' }], uses, 3, actor, 1)
  payUse(cost, uses, actor)
  assert.equal(actor.conditions[1].magnitude, 3)
  assert.deepEqual(
    conditions.filter((t) => !used.has(t.id)),
    []
  )
})
