import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Recipient } from '../src/rules/declaration.ts'
import { declareUse, rolledUse, resolveUse, releaseCondition } from '../src/rules/resolution.ts'
import { due } from '../src/rules/timing.ts'
import { active } from '../src/rules/conditions.ts'
import { triggers } from '../src/rules/events.ts'
const bind = (...ids: string[]) => ids.map((id) => ({ id }))
const actor = (id: string): Recipient => ({
  id,
  zone: 1,
  damage: 0,
  threshold: 120,
  defeated: false,
  allied: false,
  conditions: [],
})
const roll = (degrees: number) => ({ degrees, critical: false })
test('Crawl Remove ruling · a missing match leaves Move and an otherwise legal target intact', () => {
  for (const tag of ['effect.remove', 'effect.remove-bane', 'effect.remove-boon']) {
    const a = actor('a')
    a.conditions.push(
      { kind: 'Boon', label: 'Hidden', magnitude: 3, permanent: true },
      { kind: 'Bane', label: 'Blind', magnitude: 2, environment: true }
    )
    if (tag === 'effect.remove-bane') a.conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 4 })
    if (tag === 'effect.remove-boon') a.conditions.push({ kind: 'Bane', label: 'Blind', magnitude: 5 })
    const before = structuredClone(a.conditions)
    const skill = bind('function.action', 'effect.move', tag, 'range.self')
    const use = declareUse(skill, a, [a], { targets: ['a'] })
    const frame = rolledUse(use, 'Cut the Snag', roll(29))
    assert.deepEqual(
      frame.event.effects.map((e) => e.kind),
      ['Move']
    )
    resolveUse(frame, [a], { destinations: { a: 3 } })
    assert.equal(a.zone, 3)
    assert.deepEqual(a.conditions, before)
    assert.throws(() => declareUse(skill, a, [a], { targets: [] }), /targets/)
    assert.throws(
      () =>
        declareUse(skill, a, [a], {
          targets: ['a'],
          remove: { a: [{ kind: 'Boon', name: 'Hidden' }] },
        }),
      /removal/
    )
  }
})

test('Crawl Remove ruling · choose any subset per target and never count a condition twice', () => {
  const a = actor('a'),
    b = actor('b')
  const field = [a, b]
  const skill = [
    ...bind('function.action', 'effect.remove-bane', 'effect.remove', 'range.any'),
    { id: 'unique.n-targets', n: 2 },
  ]
  const targets = ['a', 'b']
  const blind = { kind: 'Bane' as const, name: 'Blind' }
  const boost = { kind: 'Boon' as const, name: 'Boost' }
  a.conditions.push({ kind: 'Bane', label: 'Blind', magnitude: 5 })
  assert.ok(declareUse(skill, a, field, { targets }).parts.every((p) => !p.effects.length))
  const use = declareUse(skill, a, field, { targets, remove: { a: [blind] } })
  assert.deepEqual(
    use.parts.map((p) => p.effects.length),
    [1, 0]
  )
  assert.throws(
    () => declareUse(skill, a, field, { targets, remove: { a: [blind, blind] } }),
    /repeated/
  )
  a.conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 4 })
  for (const selection of [[blind], [boost]])
    assert.equal(
      declareUse(skill, a, field, { targets, remove: { a: selection } }).parts[0].effects.length,
      1
    )
  const both = declareUse(skill, a, field, { targets, remove: { a: [boost, blind] } })
  resolveUse(rolledUse(both, 'Clear', roll(10)), field)
  assert.deepEqual(
    a.conditions.map((c) => c.magnitude),
    [3, 2]
  )
})

test('SRD Targeting, Trigger Events, Opposition · one declared Damage, one event, locked targets and nested support', () => {
  const [a, b, c] = ['a', 'b', 'c'].map(actor),
    field = [a, b, c]
  const attack = [
    ...bind(
      'function.action',
      'effect.attack',
      'damage.cold',
      'damage.fire',
      'bane.blind',
      'range.same-zone'
    ),
    { id: 'unique.n-targets', n: 2 },
  ]
  const selected = { targets: ['b', 'c'] }
  assert.throws(() => declareUse(attack, a, field, selected), /Damage/)
  const use = declareUse(attack, a, field, { ...selected, damage: 'Fire' })
  const hit = rolledUse(use, 'a.fire', roll(30))
  assert.ok(triggers('On Bane', hit.event))
  assert.ok(triggers('On X', hit.event, 'Fire'))
  assert.ok(!triggers('On X', hit.event, 'Cold'))
  const defense = declareUse(
    bind('function.reaction', 'trigger.on-attack', 'opposition.defend', 'range.self-only'),
    b,
    field,
    { targets: ['b'] },
    hit.event
  )
  const guard = rolledUse(defense, 'b.guard', roll(15), hit)
  assert.throws(() => resolveUse(hit, field), /pending Reaction/)
  const help = declareUse(
    bind('function.reaction', 'trigger.on-defend', 'effect.support', 'range.same-zone'),
    c,
    field,
    { targets: ['b'] },
    guard.event
  )
  const support = rolledUse(help, 'c.support', roll(10), guard)
  c.zone = 5
  c.conditions.push({ kind: 'Boon', label: 'Reduce X', x: 'Fire', magnitude: 10 })
  resolveUse(support, field, {}, guard)
  resolveUse(guard, field, {}, hit)
  assert.throws(() => rolledUse(defense, 'b.guard', roll(15), hit), /Repeated/)
  resolveUse(hit, field)
  assert.deepEqual([b.damage, c.damage], [5, 20])
  assert.equal(b.conditions[0].magnitude, 1)
  assert.equal(c.conditions[1].magnitude, 6)
  assert.throws(() => resolveUse(hit, field), /Already/)
})
test('SRD Multiremoval and order · simultaneous adjustments, reject invalid choices without partial payment', () => {
  const a = actor('a')
  a.conditions.push(
    { kind: 'Bane', label: 'Reduce Recover', magnitude: 10 },
    { kind: 'Bane', label: 'Blind', magnitude: 5 }
  )
  a.damage = 60
  const use = bind(
    'function.action',
    'effect.remove-bane',
    'effect.recover',
    'unique.multiremoval',
    'range.self'
  )
  const remove = a.conditions.map(({ kind, label: name }) => ({ kind, name }))
  assert.throws(() => declareUse(use, a, [a], { targets: ['a'], remove: { a: [remove[0], remove[0]] } }))
  const cast = rolledUse(
    declareUse(use, a, [a], { targets: ['a'], remove: { a: remove } }),
    'a.cleanse',
    roll(50)
  )
  assert.throws(() => resolveUse(cast, [a], { order: { a: [1, 1, 0] } }))
  assert.equal(a.damage, 60)
  resolveUse(cast, [a], { order: { a: [2, 1, 0] } })
  assert.equal(a.damage, 20)
  assert.equal(active(a.conditions).length, 0)
})
test('SRD Delayed N X and Cumulative X · lock magnitude at resolution and apply on the owner turn', () => {
  const a = actor('a'),
    b = actor('b')
  b.conditions.push(
    { kind: 'Bane', label: 'Blind', magnitude: 7 },
    { kind: 'Boon', label: 'Reduce Bane', magnitude: 5 }
  )
  const use = declareUse(
    [
      ...bind('function.action', 'effect.attack', 'range.same-zone'),
      { id: 'bane.delayed-n-x', n: 2, x: { id: 'bane.cumulative-x', x: { id: 'bane.blind' } } },
    ],
    a,
    [a, b],
    { targets: ['b'] }
  )
  const frame = rolledUse(use, 'a.flash', roll(30))
  const {
    delayed: [item],
  } = resolveUse(frame, [a, b], { turn: 4 })
  assert.equal(b.conditions[0].magnitude, 7)
  assert.ok(!due(item, { type: 'turnStart', number: 6, owner: 'b' }))
  assert.ok(due(item, { type: 'turnStart', number: 6, owner: 'a' }))
  b.conditions.pop()
  releaseCondition(item, b)
  assert.equal(b.conditions[0].magnitude, 12)
})
test('SRD Explosive and Move · include every eligible target, validate every destination before committing', () => {
  const a = actor('a'),
    b = actor('b'),
    c = actor('c'),
    field = [a, b, c]
  const use = declareUse(
    [...bind('function.action', 'effect.move', 'range.same-zone'), { id: 'unique.explosive-n', n: 1 }],
    a,
    field,
    { targets: [], zones: [1], includeSelf: false }
  )
  const cast = rolledUse(use, 'a.wind', roll(27))
  assert.throws(() => resolveUse(cast, field, { destinations: { b: 3, c: 4 } }))
  assert.equal(b.zone, 1)
  resolveUse(cast, field, { destinations: { b: 3, c: 2 } })
  assert.deepEqual(
    field.map((x) => x.zone),
    [1, 3, 2]
  )
})

test('SRD Interpose · targeting the initiator replaces all recipients and carries opposition', () => {
  const a = actor('a'),
    b = actor('b'),
    c = actor('c'),
    d = actor('d'),
    field = [a, b, c, d]
  const use = declareUse(
    [
      ...bind('function.action', 'effect.attack', 'damage.fire', 'range.same-zone'),
      { id: 'unique.n-targets', n: 2 },
    ],
    a,
    field,
    { targets: ['b', 'c'] }
  )
  const hit = rolledUse(use, 'a.fire', roll(38))
  const defense = declareUse(
    bind(
      'function.reaction',
      'trigger.on-attack',
      'opposition.defend',
      'unique.interpose',
      'range.same-zone'
    ),
    d,
    field,
    { targets: ['a'], interpose: true },
    hit.event
  )
  const guard = rolledUse(defense, 'd.guard', roll(14), hit)
  assert.deepEqual(hit.event.targets, ['d'])
  resolveUse(guard, field, {}, hit)
  resolveUse(hit, field)
  assert.deepEqual(
    field.map((t) => t.damage),
    [0, 0, 0, 24]
  )
})
test('SRD Targeting · mixed Remove declarations allocate a distinct selection per Tag regardless of order', () => {
  const a = actor('a')
  a.conditions.push(
    { kind: 'Bane', label: 'Hinder', magnitude: 2 },
    { kind: 'Boon', label: 'Hidden', magnitude: 3 }
  )
  const tags = bind('function.action', 'range.self', 'effect.remove', 'effect.remove-bane')
  const picked = a.conditions.map(({ kind, label: name }) => ({ kind, name }))
  for (const choices of [picked, picked.toReversed()]) {
    const use = declareUse(tags, a, [a], { targets: ['a'], remove: { a: choices } })
    assert.equal(use.parts[0].effects.length, 2)
  }
  assert.equal(
    declareUse(tags, a, [a], { targets: ['a'], remove: { a: [picked[0]] } }).parts[0].effects.length,
    1
  )
  assert.throws(() =>
    declareUse(tags, a, [a], { targets: ['a'], remove: { a: [picked[0], picked[0]] } })
  )
})

test('Crawl · each flexible Remove accepts zero picks even with eligible matches and preserves Move', () => {
  for (const removes of [
    bind('effect.remove'),
    bind('effect.remove-bane'),
    bind('effect.remove-boon'),
    bind('effect.remove', 'unique.multiremoval'),
  ]) {
    const a = actor('a')
    a.conditions.push(
      { kind: 'Bane', label: 'Blind', magnitude: 2 },
      { kind: 'Boon', label: 'Hidden', magnitude: 3 }
    )
    const tags = [...bind('function.action', 'effect.move', 'range.self'), ...removes]
    const before = structuredClone(a.conditions)
    for (const remove of [undefined, { a: [] }]) {
      const use = declareUse(tags, a, [a], { targets: ['a'], remove })
      const frame = rolledUse(use, 'Step', roll(29))
      assert.deepEqual(
        frame.event.effects.map((e) => e.kind),
        ['Move']
      )
      resolveUse(frame, [a], { destinations: { a: a.zone + 1 } })
      assert.deepEqual(a.conditions, before)
    }
    assert.equal(a.zone, 3)
    const all = a.conditions.map((c) => ({ kind: c.kind, name: c.label }))
    if (removes.length === 1)
      assert.throws(() => declareUse(tags, a, [a], { targets: ['a'], remove: { a: all } }), /selection/)
    if (removes[0].id !== 'effect.remove') {
      const wrong = removes[0].id === 'effect.remove-boon' ? all[0] : all[1]
      assert.throws(
        () => declareUse(tags, a, [a], { targets: ['a'], remove: { a: [wrong] } }),
        /selection/
      )
    }
  }
})

test('SRD 41 · Automatic selects a matching Boon and still triggers without a match', () => {
  const a = actor('a'),
    b = actor('b')
  b.conditions.push({ kind: 'Boon', label: 'Hidden', magnitude: 3 })
  const tags = bind(
    'function.reaction',
    'trigger.on-attack',
    'restriction.automatic',
    'restriction.source-only',
    'effect.remove-boon',
    'range.any'
  )
  const event = { kind: 'Action' as const, tags: ['Attack'], targets: ['a'], source: 'b', effects: [] }
  const use = declareUse(tags, a, [a, b], { targets: [] }, event)
  assert.deepEqual(use.parts, [
    { id: 'b', effects: [{ effect: { kind: 'Remove', selected: { kind: 'Boon', name: 'Hidden' } } }] },
  ])
  b.conditions = []
  assert.deepEqual(declareUse(tags, a, [a, b], { targets: [] }, event).parts, [{ id: 'b', effects: [] }])
})

test('Remove X reserves the named condition once without consuming flexible capacity', () => {
  const a = actor('a')
  a.conditions.push(
    { kind: 'Bane', label: 'Blind', magnitude: 2 },
    { kind: 'Bane', label: 'Immobile', magnitude: 2 }
  )
  const tags = [
    ...bind('function.action', 'effect.remove-bane', 'range.self'),
    { id: 'effect.remove-specific', x: { id: 'bane.blind' } },
  ]
  const names = (picks: string[]) =>
    declareUse(tags, a, [a], {
      targets: ['a'],
      remove: { a: picks.map((name) => ({ kind: 'Bane', name })) },
    }).parts[0].effects.flatMap(({ effect }) => (effect.kind === 'Remove' ? [effect.selected.name] : []))
  assert.deepEqual(names([]), ['Blind'])
  assert.deepEqual(names(['Immobile']), ['Blind', 'Immobile'])
  assert.deepEqual(names(['Blind', 'Immobile']), ['Blind', 'Immobile'])
  a.conditions[0].permanent = true
  assert.deepEqual(names([]), [])
})
