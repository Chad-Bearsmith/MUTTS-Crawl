import { requiredPermanentMagnitude } from '../src/rules/flaws.ts'
import { beginTurn } from '../src/rules/runtime.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { generateSkill, type Purchase } from '../src/rules/construction.ts'
import { tags, quote, type Binding } from '../src/rules/library.ts'
import { active, reduce, type Condition } from '../src/rules/conditions.ts'
import { activate, finish, prepare, unit, useSkill, refresh } from '../src/rules/runtime.ts'

type Tag = Binding | string
const buy = (name: string, ...required: Tag[]) => generateSkill(3, { name, required, points: 250 })
const actor = (id: string, ...p: Purchase[]) =>
  unit(
    { id, zone: 1, conditions: [], damage: 0, threshold: 1000, allied: id !== 'B', defeated: false },
    8,
    p
  )
const time = { active: 'A', round: 3, turn: 1 }
const use = (...targets: string[]) => ({ ...time, targets })
const cold = ['function.action', 'damage.cold', 'range.any']
const heal = ['function.action', 'effect.recover', 'range.any']
const bane: Condition = { kind: 'Bane', label: 'Blind', magnitude: 5 }
const boon: Condition = { kind: 'Boon', label: 'Hidden', magnitude: 5 }

test('Skill Tags · every Damage type through targeting, adjusted degrees, Damage and the emitted event', () => {
  for (const tag of tags.filter((t) => t.category === 'Damage')) {
    const p = buy('Strike', 'function.action', tag.id, 'range.any')
    const a = actor('A', p),
      b = actor('B')
    b.conditions.push({ kind: 'Boon', label: 'Reduce X', x: tag.label, magnitude: 3 })
    const { frame, roll } = useSkill([a, b], a, p.name, use('B'), 7)
    assert.deepEqual(frame!.event.effects, [{ kind: 'Damage', label: tag.label }])
    finish([a, b], frame!)
    assert.equal(b.damage, roll.degrees - 3)
  }
})
test('Range Tags · generated Actions enforce each exact distance and separate Self from zero', () => {
  for (const t of tags.filter((t) => t.category === 'Range' && t.label !== 'Self Only')) {
    const p = buy('Mend', 'function.action', 'effect.recover', t.id)
    const a = actor('A', p),
      b = actor('B')
    for (let distance = 0; distance <= 4; distance++) {
      b.zone = 1 + distance
      b.damage = 400
      const attempt = () => useSkill([a, b], a, p.name, use('B'), 9)
      if (t.label === 'Any' || t.label === String(distance)) {
        finish([a, b], attempt().frame!)
        assert.ok(b.damage < 400)
      } else assert.throws(attempt, /target/)
    }
    const self = () => prepare([a, b], a, p.name, use('A'))
    if (['Self', 'Any', '0'].includes(t.label)) assert.ok(self())
    else assert.throws(self, /target/)
  }
})
test('Skill Tags · Versatile and Ignore require legal declarations, Weak precedes adjustments and Minimal follows them', () => {
  const p = buy(
    'Frost',
    ...cold,
    'unique.versatile',
    'restriction.weak',
    'unique.ignore',
    'unique.unreducable',
    'unique.lucky'
  )
  const a = actor('A', p, buy('Touch', ...cold, 'restriction.minimal', 'restriction.unlucky'))
  const b = actor('B')
  b.conditions.push(boon)
  const weak = p.bindings.find((b) => b.id === 'restriction.weak')!
  const omit = p.bindings.find((b) => b.id === 'unique.unreducable')!
  const q = prepare([a, b], a, p.name, { ...use('B'), omit: [omit] })
  assert.equal(q.total, p.total)
  assert.equal(q.mode, 'advantage')
  const r = useSkill([a, b], a, p.name, { ...use('B'), omit: [omit] }, 5)
  finish([a, b], r.frame!)
  assert.equal(b.damage, Math.ceil(r.roll.degrees / 2) - 5)
  const n = b.damage
  const unbound = useSkill([a, b], a, p.name, { ...use('B'), omit: [weak] }, 5)
  finish([a, b], unbound.frame!)
  assert.equal(unbound.total, p.total! + quote(weak))
  assert.equal(b.damage, n + unbound.roll.degrees)
  const minimal = useSkill([a, b], a, 'Touch', use('B'), 3)
  assert.equal(minimal.mode, 'disadvantage')
  const before = b.damage
  finish([a, b], minimal.frame!)
  assert.equal(b.damage, before + 1)
})

test('Targeting · Explosive Self-Destructive, Multitarget and N Targets obey different selection rules', () => {
  const explode = buy(
    'Burst',
    ...cold,
    { id: 'unique.explosive-n', n: 1 },
    'restriction.self-destructive'
  )
  const a = actor(
    'A',
    explode,
    buy('Wave', ...cold, { id: 'unique.multitarget-n', n: 1 }),
    buy('Twin', ...cold, { id: 'unique.n-targets', n: 2 })
  )
  const b = actor('B'),
    d = actor('D'),
    e = actor('E')
  e.zone = 2
  const field = [a, b, d, e]
  const burst = useSkill(field, a, 'Burst', { ...use(), zones: [1], includeSelf: false }, 10)
  assert.deepEqual(burst.frame!.event.targets, ['A', 'B', 'D'])
  finish(field, burst.frame!)
  assert.equal(a.damage, b.damage)
  assert.equal(e.damage, 0)
  assert.throws(() => prepare(field, a, 'Wave', { ...use('B', 'E'), zones: [1] }))
  assert.throws(() => prepare(field, a, 'Twin', use('A', 'D', 'E')))
  const wave = useSkill(field, a, 'Wave', { ...use('A', 'B', 'D'), zones: [1] }, 10)
  finish(field, wave.frame!)
  const twin = useSkill(field, a, 'Twin', use('D', 'E'), 10)
  finish(field, twin.frame!)
  assert.equal(d.damage, b.damage + e.damage)
})

test('Restriction Tags · actor, target, allies, wound thresholds and Resuscitate', () => {
  const clauses: [Tag, boolean, boolean][] = [
    ['restriction.if-wounded', true, false],
    ['restriction.if-not-wounded', true, true],
    [{ id: 'restriction.over-n-10-wounded', n: 5 }, true, false],
    [{ id: 'restriction.under-n-10-wounded', n: 5 }, true, true],
    ['restriction.if-target-wounded', false, false],
    ['restriction.if-target-not-wounded', false, true],
  ]
  for (const [gate, own, healthy] of clauses) {
    const p = buy('Mend', ...heal, gate)
    const a = actor('A', p),
      b = actor('B')
    const who = own ? a : b
    const preview = () => prepare([a, b], a, p.name, use('B'))
    who.damage = healthy ? 0 : 750
    assert.ok(preview())
    who.damage = healthy ? 750 : 0
    assert.throws(preview, /conditions|targets/)
    if (typeof gate === 'object') {
      who.damage = 500
      assert.ok(preview())
    }
  }
  const a = actor(
    'A',
    buy('Rescue', ...heal, 'unique.resuscitate', 'restriction.if-target-defeated'),
    buy('Aid', ...heal, 'restriction.others', 'restriction.if-target-not-defeated'),
    buy(
      'Light',
      ...heal,
      { id: 'restriction.if-x', x: 'Hidden' },
      { id: 'restriction.if-target-x', x: 'Blind' }
    )
  )
  const b = actor('B'),
    c = actor('C'),
    field = [a, b, c]
  const aid = (target: string) => prepare(field, a, 'Aid', use(target))
  assert.throws(() => aid('A'))
  assert.throws(() => aid('B'))
  assert.ok(aid('C'))
  c.damage = 500
  c.defeated = true
  assert.throws(() => aid('C'))
  finish(field, useSkill(field, a, 'Rescue', use('C'), 7).frame!)
  assert.ok(c.damage > 0 && !c.defeated)
  const light = () => prepare(field, a, 'Light', use('B'))
  assert.throws(light)
  a.conditions.push(boon)
  assert.throws(light)
  b.conditions.push(bane)
  assert.ok(light())
})

test('Reaction Tags · eligibility changes with source, recipient, target, initial and final result', () => {
  const response = (name: string, ...tags: Tag[]) =>
    buy(name, 'function.reaction', 'trigger.on-attack', 'effect.recover', 'range.any', ...tags)
  const a = actor(
    'A',
    buy('Strike', ...cold),
    response('Mine', 'restriction.self-active', 'restriction.recipient-only')
  )
  const b = actor(
    'B',
    response(
      'Counter',
      'restriction.if-targeted',
      'restriction.reactive',
      'restriction.source-only',
      'restriction.if-initial-success'
    ),
    response('Failure', 'restriction.if-initial-failure')
  )
  const c = actor(
    'C',
    response('Reach', 'unique.dynamic', 'restriction.if-not-targeted'),
    response('Local', 'unique.target-self'),
    response(
      'Observe',
      { id: 'restriction.if-recipient-x', x: 'Blind' },
      { id: 'restriction.if-source-x', x: 'Hidden' }
    ),
    response('After', 'restriction.if-success'),
    response('Miss', 'restriction.if-failure')
  )
  const field = [a, b, c, actor('D')]
  const frame = useSkill(field, a, 'Strike', use('B'), 3).frame!
  const attempt = (who: typeof a, name: string, id: string) => prepare(field, who, name, use(id), frame)
  assert.ok(attempt(a, 'Mine', 'B'))
  assert.throws(() => attempt(a, 'Mine', 'A'))
  assert.ok(attempt(b, 'Counter', 'A'))
  assert.throws(() => attempt(b, 'Counter', 'B'))
  assert.throws(() => attempt(b, 'Failure', 'B'))
  assert.ok(attempt(c, 'Reach', 'D'))
  assert.ok(attempt(c, 'Local', 'C'))
  assert.throws(() => attempt(c, 'Local', 'D'))
  assert.throws(() => attempt(c, 'Observe', 'B'))
  a.conditions.push(boon)
  b.conditions.push(bane)
  assert.ok(attempt(c, 'Observe', 'B'))
  assert.throws(() => attempt(c, 'After', 'B'))
  finish(field, frame)
  assert.ok(attempt(c, 'After', 'B'))
  assert.throws(() => attempt(c, 'Miss', 'B'))
})
test('Unreactable, Undefendable and Unopposable · prevent only the specified responses', () => {
  for (const [tag, attack] of [
    ['unique.unreactable', true],
    ['unique.undefendable', true],
    ['unique.unopposable', false],
    ['unique.unreactable', false],
  ] as const) {
    const p = buy('Event', ...(attack ? cold : heal), tag)
    const reaction = (name: string, effect: string) =>
      buy(name, 'function.reaction', 'trigger.on-action', effect, 'range.self-only')
    const a = actor('A', p),
      b = actor(
        'B',
        reaction('Other', 'effect.recover'),
        reaction('Block', attack ? 'opposition.defend' : 'opposition.oppose')
      )
    const field = [a, b],
      f = useSkill(field, a, p.name, use('B'), 7).frame!
    const reply = (name: string) => prepare(field, b, name, use('B'), f)
    const [yes, no] = tag === 'unique.unreactable' ? ['Block', 'Other'] : ['Other', 'Block']
    assert.ok(reply(yes))
    assert.throws(() => reply(no))
  }
})
test('Static Boons · Activated, X Activation, Permanent, Stackable and Defeat gates', () => {
  const a = actor(
    'A',
    buy('Glow', 'function.passive', 'boon.hidden', 'unique.permanent'),
    buy('Mist', 'function.passive', 'boon.hidden', 'unique.stackable', 'unique.activated', {
      id: 'restriction.x-activation',
      x: { id: 'restriction.charges', n: 1 },
    }),
    buy('Shelter', 'function.passive', 'boon.boost', 'restriction.if-defeated'),
    buy('Light', 'function.passive', 'boon.fortune', 'restriction.if-not-defeated')
  )
  const magnitude = (label: string) =>
    active(a.conditions).find((c) => c.label === label)?.magnitude ?? 0
  const initial = magnitude('Hidden')
  assert.ok(initial > 0 && magnitude('Boost') === 0 && magnitude('Fortune') > 0)
  activate(a, 'Mist', ['Hidden'], true, 3)
  assert.equal(magnitude('Hidden'), initial + a.catalog[1].purchase.magnitude!)
  reduce(a.conditions, 'Boon', 'Hidden', 1000)
  assert.equal(magnitude('Hidden'), initial)
  activate(a, 'Mist', ['Hidden'], false, 3)
  assert.throws(() => activate(a, 'Mist', ['Hidden'], true, 4), /Charges/)
  a.defeated = true
  refresh(a)
  assert.ok(magnitude('Boost') > 0 && !magnitude('Fortune'))
})

test('R22 and R26 · Permanent Flaws price duration and priority differently from numerical penalties', () => {
  const context = { skills: ['Shine'], customBanes: ['Ash'] }
  assert.equal(requiredPermanentMagnitude({ id: 'bane.compel' }), 40)
  for (const bane of [
    { id: 'bane.control' },
    { id: 'bane.compel-x', x: 'Ring the Bell' },
    { id: 'flaw-bane.disable-x', x: 'Shine' },
    { id: 'flaw-bane.inactivate-x', x: 'Hidden' },
    { id: 'bane.z-bane', z: 'Ash' },
    { id: 'bane.misfortune' },
    { id: 'flaw-bane.misfortune-x', x: 'Shine' },
  ]) {
    const request = { purpose: 'Flaw' as const, required: ['flaw.permanent', bane], context }
    const p = generateSkill(4, request)
    assert.equal(p.magnitude, quote(bane))
    assert.throws(() => generateSkill(4, { ...request, points: p.points + 5 }), /Permanent Magnitude/)
  }
  assert.equal(
    generateSkill(4, { purpose: 'Flaw', required: ['flaw.permanent', 'bane.blind'], points: 70 })
      .magnitude,
    5
  )
})

test('Crawl ruling · switching Regenerate back on resumes its turn effect without a free healing loop', () => {
  const a = actor('A', buy('Sunlight', 'function.passive', 'boon.regenerate', 'unique.activated'))
  a.damage = 350
  for (let i = 0; i < 5; i++) {
    activate(a, 'Sunlight', ['Regenerate'], true, 3)
    activate(a, 'Sunlight', ['Regenerate'], false, 3)
  }
  beginTurn(a, 1)
  assert.equal(a.damage, 350)
  activate(a, 'Sunlight', ['Regenerate'], true, 4)
  assert.equal(a.damage, 350)
  beginTurn(a, 2)
  assert.equal(a.damage, 350 - a.catalog[0].purchase.magnitude!)
})
