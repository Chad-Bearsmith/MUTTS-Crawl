import { exampleBuild, examples } from './workshop.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initiative, roundLabel } from '../src/rules/rounds.ts'
import { usageBlock } from '../src/rules/declaration.ts'
import { compile, generateSkill, stream, type Purchase } from '../src/rules/construction.ts'
import { tags, type Binding } from '../src/rules/library.ts'
import { unit, useSkill, release, finish } from '../src/rules/runtime.ts'
import {
  declare,
  encounter,
  pass,
  windowFor,
  openTurn,
  closeTurn,
  resume,
  resolveNext,
  universal,
  roundBoundary,
  type Encounter,
} from '../src/rules/encounter.ts'
import { apply } from '../src/rules/conditions.ts'
import { occupy } from '../src/rules/effects.ts'
import { reactionTarget } from '../src/rules/events.ts'

const buy = (name: string, ...required: (Binding | string)[]) =>
  generateSkill(7, { name, points: 160, required })
const fighter = (id: string, ...skills: Purchase[]) =>
  unit(
    { id, zone: 1, damage: 0, threshold: 500, allied: id === 'A', conditions: [], defeated: false },
    6,
    [
      ...skills,
      ...['Stamina', 'Health'].map((name) =>
        generateSkill(7, { name, points: 70, required: ['function.universal'] })
      ),
    ]
  )
const time = { active: 'A', turn: 1, round: 1 }
const delayed = { id: 'restriction.delayed-n', n: 1 }
const early = { type: 'release' as const, owner: 'A' }
const action = ['function.action', 'range.any', 'damage.fire']
const future = { targets: [], deferTargets: true, critical: 'double' as const }
function settle(s: Encounter) {
  pass(s)
  pass(s)
}
test('SRD Delay · choose recipients at release, freeze damage, effects, Blind and Criticals when rolling', () => {
  const a = fighter(
    'A',
    buy(
      'Burst',
      'function.action',
      'damage.cold',
      'damage.fire',
      'range.same-zone',
      'unique.delay',
      'restriction.if-wounded'
    )
  )
  const b = fighter('B'),
    c = fighter('C')
  b.zone = 3
  c.zone = 4
  a.damage = 5
  apply(a.conditions, { kind: 'Bane', label: 'Blind', magnitude: 7 })
  const f = [a, b, c]
  const cmd = { ...time, ...future, delayUntil: { type: 'indefinite' as const }, damage: 'Cold' }
  const before = structuredClone(f)
  assert.throws(() => useSkill(f, a, 'Burst', { ...cmd, targets: ['B'] }, 11))
  assert.throws(() => useSkill(f, a, 'Burst', { ...cmd, damage: undefined }, 11))
  assert.deepEqual(f, before)
  const result = useSkill(f, a, 'Burst', cmd, 11)
  const item = result.scheduled!,
    q = [item]
  assert.equal(result.total, a.catalog[0].purchase.total! - 7)
  assert.equal(result.roll.degrees, 2 * (result.total - 11))
  assert.equal(item.targets, undefined)
  assert.equal(a.ap, 5)
  assert.equal(result.frame, undefined)
  a.conditions = []
  a.damage = 0
  c.zone = 1
  assert.throws(() => release(q, item, early, f, { targets: ['B'] }))
  assert.equal(q.length, 1)
  const frame = release(q, item, early, f, { targets: ['C'] })
  assert.ok(frame)
  assert.deepEqual(frame.event.targets, ['C'])
  assert.equal(frame.event.initial, result.roll.degrees)
  assert.deepEqual(frame.event.effects, [{ kind: 'Damage', label: 'Cold' }])
  assert.equal(a.ap, 5)
  assert.throws(() => release(q, item, early, f, { targets: ['C'] }))
})
test('SRD Delayed N · original targets persist across movement, Defeat and former initiative slots', () => {
  const a = fighter('A', buy('Spark', 'function.action', 'range.same-zone', 'damage.fire', delayed))
  const b = fighter('B')
  const s = encounter([a, b], time, 7)
  const roll = declare(s, 'A', 'Spark', { targets: ['B'], critical: 'double' })
  const rng = s.rng
  assert.throws(() => resume(s, early, s.skills[0]))
  assert.throws(() => resume(s, { type: 'turnStart', owner: 'A', number: 2 }, s.skills[0]))
  closeTurn(s)
  b.zone = 5
  a.removed = true
  a.defeated = true
  openTurn(s, 'B', 1)
  assert.equal(windowFor(s).pending.length, 0)
  assert.equal(s.rng, rng)
  universal(s, 'B', 'Stamina')
  settle(s)
  assert.throws(() => universal(s, 'B', 'Stamina'))
  closeTurn(s)
  assert.throws(() => openTurn(s, 'B', 1))
  openTurn(s, 'A', 2)
  const [job] = windowFor(s).pending
  const held = s.rng
  assert.throws(() => resolveNext(s, job, { targets: ['A'] }))
  resolveNext(s, job)
  settle(s)
  assert.equal(s.rng, held)
  assert.equal(b.damage, roll.degrees)
  assert.throws(() => resolveNext(s, job))
})
test('SRD Delay · exact trigger, no retroactive activation, no reroll, one Reaction ledger per event', () => {
  const a = fighter(
    'A',
    buy('Trap', ...action, 'unique.delay'),
    buy('Wind', 'function.action', 'effect.move', 'range.self')
  )
  const b = fighter('B')
  const s = encounter([a, b], time, 3)
  const before = structuredClone(s)
  assert.throws(() =>
    declare(s, 'A', 'Trap', { ...future, delayUntil: { type: 'turnStart', number: 1, owner: 'A' } })
  )
  assert.throws(() =>
    declare(s, 'A', 'Trap', { ...future, delayUntil: { type: 'roundStart', number: 1 } })
  )
  assert.deepEqual(s, before)
  const roll = declare(s, 'A', 'Trap', { ...future, delayUntil: { type: 'event', label: 'On Move' } })
  assert.equal(windowFor(s).phase, 'idle')
  declare(s, 'A', 'Wind', { targets: ['A'], critical: 'double' })
  const parent = s.stack[0]
  assert.throws(() => pass(s), /Scheduled/)
  const [job] = windowFor(s).pending
  const held = structuredClone(s)
  assert.throws(() => resolveNext(s, job, { targets: ['Z'] }))
  assert.deepEqual(s, held)
  resolveNext(s, job, { targets: ['B'] })
  assert.equal(s.stack.at(-1)?.event.initial, roll.degrees)
  assert.equal(s.rng, held.rng)
  assert.equal(windowFor(s).pending.length, 0)
  settle(s)
  assert.equal(s.stack.at(-1), parent)
  settle(s)
  assert.equal(s.skills.length, 0)
  assert.equal(s.jobs.length, 0)
})
test('Crawl · a delayed Deployment Skill resolves before Round 1 and gets its full cooldown', () => {
  const step = buy(
    'Cloud Step',
    'function.action',
    'effect.move',
    'unique.deployment',
    'unique.delay',
    'restriction.cooldown-2',
    'range.self'
  )
  const a = fighter('A', step)
  const s = encounter([a, fighter('B')], { active: 'A', turn: 0, round: 0 }, 0)
  s.ended = true
  assert.equal(roundLabel(s.time.round), 'Deployment Round')
  declare(s, 'A', 'Cloud Step', {
    targets: ['A'],
    deployment: true,
    critical: 'double',
    delayUntil: { type: 'roundEnd', number: 0 },
  })
  roundBoundary(s, 'roundEnd', 0)
  assert.equal(s.jobs.length, 1)
  resolveNext(s, windowFor(s).pending[0])
  settle(s)
  assert.equal(s.skills.length, 0)
  const { uses } = a.catalog[0]
  assert.equal(uses.round, 0)
  openTurn(s, 'A', 1)
  assert.equal(roundLabel(s.time.round), 'Round 1')
  assert.equal(usageBlock('Cooldown 2', 1, uses), 'Available in Round 2')
  assert.equal(usageBlock('Cooldown 2', 2, uses), undefined)
})

test('SRD Delay · voluntary early release and round boundaries', () => {
  const a = fighter('A', buy('Rain', ...action, 'unique.delay'))
  const s = encounter([a, fighter('B')], time, 0)
  for (let i = 0; i < 2; i++)
    declare(s, 'A', 'Rain', {
      targets: ['B'],
      delayUntil: { type: 'roundEnd', number: 1 },
      critical: 'double',
    })
  resume(s, early, s.skills[0])
  settle(s)
  closeTurn(s)
  roundBoundary(s, 'roundEnd', 1)
  const [job] = windowFor(s).pending
  assert.throws(() => openTurn(s, 'A', 2))
  resolveNext(s, job)
  settle(s)
  assert.equal(s.skills.length, 0)
})
test('SRD Environmental Zones and Banes · simultaneous effects, mandatory Defend on Recurring, no phantom caster', () => {
  const guard = buy(
    'Ward',
    'function.reaction',
    'trigger.on-damage',
    'opposition.defend',
    'range.self-only',
    'restriction.automatic'
  )
  const a = fighter('A', guard)
  const s = encounter([a, fighter('B')], time, 17)
  a.damage = 40
  a.conditions = occupy([], 1, [
    {
      zones: [1],
      interactable: false,
      effects: [
        { kind: 'Bane', label: 'Recurring X', x: 'Fire', magnitude: 10 },
        { kind: 'Boon', label: 'Regenerate', magnitude: 4 },
      ],
    },
  ])
  assert.equal(s.jobs.length, 0)
  closeTurn(s)
  openTurn(s, 'A', 2)
  const jobs = windowFor(s).pending
  assert.equal(jobs.length, 2)
  const fire = jobs.find((j) => j.kind === 'pulse' && j.pulse.effect === 'Damage')!
  resolveNext(s, fire)
  assert.equal(s.stack[0].event.kind, 'Other')
  assert.equal(s.stack[0].event.source, '')
  assert.throws(() => pass(s), /Automatic/)
  assert.throws(() =>
    resolveNext(
      s,
      jobs.find((j) => j !== fire)!
    )
  )
  const [auto] = windowFor(s).required
  declare(s, 'A', auto.name, { ...auto.commands[0], critical: 'double' })
  settle(s)
  settle(s)
  assert.equal(a.damage, 40)
  resolveNext(s, windowFor(s).pending[0])
  settle(s)
  assert.equal(a.damage, 36)
  assert.throws(() => closeTurn(s), /Universal/)
  universal(s, 'A', 'Stamina')
  settle(s)
  closeTurn(s)
})
test('SRD Delayed N X · delayed Bane application creates an interruptible Recurring event, then another next turn', () => {
  const a = fighter(
    'A',
    buy('Embers', 'function.action', 'range.any', {
      id: 'bane.delayed-n-x',
      n: 1,
      x: { id: 'bane.recurring-x', x: 'Fire' },
    })
  )
  const b = fighter('B')
  const s = encounter([a, b], time, 7)
  const roll = declare(s, 'A', 'Embers', { targets: ['B'], critical: 'double' })
  settle(s)
  assert.equal(b.conditions.length, 0)
  closeTurn(s)
  openTurn(s, 'A', 2)
  resolveNext(s, windowFor(s).pending[0])
  assert.equal(b.damage, 0)
  resolveNext(s, windowFor(s).pending[0])
  settle(s)
  assert.equal(b.damage, Math.ceil(roll.degrees / 5))
  universal(s, 'A', 'Stamina')
  settle(s)
  closeTurn(s)
  openTurn(s, 'B', 2)
  resolveNext(s, windowFor(s).pending[0])
  settle(s)
  assert.equal(b.damage, 2 * Math.ceil(roll.degrees / 5))
})
test('R12 · Source Only checks all results even when the initiator is also a recipient', () => {
  const e = {
    kind: 'Action' as const,
    tags: ['Attack'],
    effects: [],
    source: 'A',
    targets: ['A', 'B'],
    resolved: { A: [{kind:'Damage',label:'Fire',success:false}], B: [{kind:'Damage',label:'Fire',success:true}] },
  }
  assert.ok(reactionTarget(e, ['Source Only', 'If Success'], 'C', 'A'))
  assert.ok(!reactionTarget(e, ['Recipient Only', 'If Success'], 'C', 'A'))
})

test('SRD Environmental Zones · one Interactable source across distant zones, independent local modifiers', () => {
  const sweep = buy('Sweep', 'function.action', 'effect.remove-bane', 'range.distance-1')
  const a = fighter(
    'A',
    sweep,
    buy('Heat', ...action),
    buy('Step', 'function.action', 'range.self', 'effect.move')
  )
  const b = fighter('B')
  b.zone = 5
  const storm = {
    zones: [5, 2],
    interactable: true,
    effects: [{ kind: 'Bane' as const, label: 'Blind', magnitude: 40 }],
  }
  const s = encounter([a, b], time, 5, { storm })
  assert.equal(b.conditions[0].magnitude, 40)
  assert.equal(a.conditions.length, 0)
  assert.throws(() => declare(s, 'A', 'Heat', { targets: ['storm'] }))
  const selected = [{ kind: 'Bane' as const, name: 'Blind' }]
  const roll = declare(s, 'A', 'Sweep', {
    targets: ['storm'],
    remove: { storm: selected },
    critical: 'double',
  })
  settle(s)
  const left = 40 - Math.ceil(roll.degrees / 5)
  assert.equal(storm.effects[0]?.magnitude ?? 0, Math.max(0, left))
  assert.equal(b.conditions[0]?.magnitude ?? 0, Math.max(0, left))
  declare(s, 'A', 'Step', { targets: ['A'], critical: 'double' })
  pass(s, { destinations: { A: 2 } })
  pass(s)
  assert.equal(a.zone, 2)
  assert.equal(a.conditions[0]?.magnitude ?? 0, Math.max(0, left))
  assert.equal(a.damage, 0)
})
test('Designer Initiative ruling · draw Stamina for each character before resolving exact ties', () => {
  const f = [fighter('A'), fighter('B'), fighter('C')]
  const r = stream(51)
  const result = initiative(f, 51)
  for (const u of f) assert.equal(result.find((e) => e.id === u.id)?.die, r.draw(100) + 1)
})
test('Workshop purchases · execute linked Z producers, Use N X, and symbolic Reaction triggers', () => {
  const names = new Set<string>(),
    costs = new Set<number>()
  let delays = 0
  for (const i of examples) {
    const b = exampleBuild(i)
    const response = b.skills.find((p) => p.labels.some((l) => l.startsWith('On Use N ')))
    const delayed = b.skills.find((p) => p.labels.includes('Delay'))
    if (!response && !delayed) continue
    const a = fighter('A', ...b.skills),
      other = fighter('B')
    a.damage = 20
    const field = [a, other]
    if (delayed) {
      const item = useSkill(
        field,
        a,
        delayed.name,
        { ...time, ...future, delayUntil: { type: 'indefinite' } },
        1
      ).scheduled!
      const frame = release([item], item, early, field, { targets: ['B'] })
      assert.ok(frame)
      assert.equal(frame.event.targets[0], 'B')
      delays++
    }
    if (response) {
      const producer = b.skills.find((p) => p.bindings.some((t) => t.z))!
      const consumer = b.skills.find((p) => p.bindings.some((t) => t.id === 'restriction.use-n-x'))!
      const cost = consumer.bindings.find((t) => t.id === 'restriction.use-n-x')!
      const cmd = { ...time, targets: ['A'] }
      const make = useSkill(field, a, producer.name, cmd, 1).frame!
      finish(field, make)
      const amount = a.conditions.find((c) => c.x === cost.x)!.magnitude
      const parent = useSkill(field, a, consumer.name, cmd, 1).frame!
      assert.equal(a.conditions.find((c) => c.x === cost.x)!.magnitude, amount - cost.n!)
      const child = useSkill(field, a, response.name, { ...cmd, free: true }, 1, parent)
      finish(field, child.frame!, { destinations: { A: 2 } }, parent)
      finish(field, parent)
      assert.equal(a.zone, 2)
      names.add(String(cost.x))
      costs.add(cost.n!)
    }
  }
  assert.equal(names.size, 4)
  assert.equal(costs.size, 3)
  assert.ok(delays > 0)
})

test('Crawl Remove ruling · Delay and Delayed N use the removal pool at target selection only', () => {
  for (const timing of [{ id: 'unique.delay' }, delayed]) {
    for (const deferTargets of [false, true]) {
      const p = compile('Siphon', 100, [
        { id: 'function.action' },
        { id: 'effect.attack' },
        { id: 'damage.fire' },
        { id: 'effect.remove-boon' },
        timing,
        { id: 'range.any' },
      ])
      const a = fighter('A', p),
        b = fighter('B')
      const field = [a, b]
      const locked = { targets: ['B'] }
      const cmd = {
        ...time,
        ...(deferTargets ? future : locked),
        ...(timing === delayed ? {} : { delayUntil: { type: 'indefinite' as const } }),
      }
      const item = useSkill(field, a, p.name, cmd, 1).scheduled!
      const q = [item]
      const at = timing === delayed ? { type: 'turnStart' as const, number: 2, owner: 'A' } : early
      assert.equal(a.ap, 5)
      if (deferTargets) {
        b.conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 3 })
        assert.throws(
          () =>
            release(q, item, at, field, {
              ...locked,
              remove: { B: [{ kind: 'Boon', name: 'Hidden' }] },
            }),
          /removal/
        )
        assert.throws(() => release(q, item, at, field, { targets: ['missing'] }), /targets/)
        assert.equal(q.length, 1)
      } else {
        // A Boon acquired later cannot become a new selection on a locked use.
        b.conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 3 })
      }
      const frame = release(q, item, at, field, deferTargets ? locked : undefined)
      assert.ok(frame)
      finish(field, frame)
      assert.equal(b.damage, p.total! - 1)
      assert.deepEqual(
        b.conditions.map((c) => c.magnitude),
        [3]
      )
      assert.equal(q.length, 0)
      assert.equal(a.ap, 5)
    }
  }
})
test('Crawl delayed targeting ruling · no remaining targets ends the use, retains AP cost, Charges and Critical flair', () => {
  const p = buy(
    'Smoke',
    'function.action',
    'range.distance-1',
    'damage.cold',
    'unique.undefendable',
    delayed,
    { id: 'restriction.charges', n: 1 }
  )
  const a = fighter('A', p),
    b = fighter('B')
  const f = [a, b]
  const result = useSkill(f, a, 'Smoke', { ...time, ...future, critical: 'flair' }, 11)
  const item = result.scheduled!,
    q = [item]
  const at = { type: 'turnStart' as const, number: 2, owner: 'A' }
  const before = structuredClone(f)
  assert.equal(release(q, item, at, f), undefined)
  assert.equal(q.length, 0)
  assert.deepEqual(f, before)
  assert.equal(a.ap, 5)
  assert.equal(a.mode, 1)
  assert.ok(a.marks.includes('Smoke'))
  assert.throws(() => useSkill(f, a, 'Smoke', { ...time, ...future }, 1), /Charges/)
  assert.throws(() => release(q, item, at, f), /due/)
})
test('Crawl delayed targeting ruling · discard an unavailable locked target once, preserve other targets', () => {
  const a = fighter('A', buy('Sky', ...action, { id: 'unique.n-targets', n: 2 }, delayed))
  const b = fighter('B'),
    c = fighter('C')
  const s = encounter([a, b, c], time, 7)
  const roll = declare(s, 'A', 'Sky', { targets: ['B', 'C'], critical: 'double' })
  declare(s, 'A', 'Sky', { targets: ['B'], critical: 'double' })
  closeTurn(s)
  b.removed = true
  openTurn(s, 'A', 2)
  const [multiple, only] = windowFor(s).pending
  const rng = s.rng
  assert.equal(resolveNext(s, only), 'noEffect')
  assert.equal(s.stack.length, 0)
  assert.equal(s.rng, rng)
  assert.throws(() => resolveNext(s, only))
  resolveNext(s, multiple)
  assert.deepEqual(s.stack[0].event.targets, ['C'])
  settle(s)
  assert.equal(b.damage, 0)
  assert.equal(c.damage, roll.degrees)
  assert.equal(s.skills.length, 0)
})

test('SRD Trigger Events · all published Trigger Tags fire on actual generated events, once per event', () => {
  for (const t of tags.filter((t) => t.category === 'Trigger')) {
    const trigger: Binding =
      t.label === 'On X'
        ? { id: t.id, x: 'Fire' }
        : t.label === 'On Remove X'
          ? { id: t.id, x: 'Blind' }
          : { id: t.id }
    const response = buy('Response', 'function.reaction', trigger, 'effect.recover', 'range.any')
    const nested = ['On Reaction', 'On Defend', 'On Oppose', 'On Support'].includes(t.label)
    const specifics: Record<string, Binding | string> = {
      'On Bane': 'bane.blind',
      'On Boon': 'boon.hidden',
      'On Move': 'effect.move',
      'On Recover': 'effect.recover',
      'On Oppose': 'effect.recover',
      'On Remove': 'effect.remove',
      'On Remove Bane': 'effect.remove-bane',
      'On Remove Boon': 'effect.remove-boon',
      'On Remove X': { id: 'effect.remove-specific', x: 'Blind' },
    }
    const root = buy('Root', 'function.action', 'range.any', specifics[t.label] ?? 'damage.fire')
    const counter = buy(
      'Counter',
      'function.reaction',
      'range.any',
      'trigger.on-action',
      t.label === 'On Oppose'
        ? 'opposition.oppose'
        : t.label === 'On Defend'
          ? 'opposition.defend'
          : 'effect.support'
    )
    const a = fighter('A', root),
      b = fighter('B', counter, response)
    const s = encounter([a, b], time, 7)
    if (['On Stamina', 'On Health', 'On Other'].includes(t.label)) {
      if (t.label === 'On Health') {
        a.defeated = true
        s.recovery.add('A')
      } else s.stamina = false
      universal(s, 'A', t.label === 'On Health' ? 'Health' : 'Stamina')
    } else {
      const boon = t.label === 'On Remove Boon'
      const selection = {
        kind: boon ? ('Boon' as const) : ('Bane' as const),
        name: boon ? 'Hidden' : 'Blind',
      }
      const removing = t.label.startsWith('On Remove')
      if (removing) b.conditions.push({ kind: selection.kind, label: selection.name, magnitude: 4 })
      declare(s, 'A', 'Root', {
        targets: ['B'],
        critical: 'double',
        remove: removing && t.label !== 'On Remove X' ? { B: [selection] } : undefined,
      })
      if (nested) declare(s, 'B', 'Counter', { targets: ['B'], critical: 'double' })
    }
    const choice = { targets: [s.stack.at(-1)!.event.targets[0]], critical: 'double' as const }
    const ap = b.ap
    declare(s, 'B', 'Response', choice)
    assert.equal(b.ap, ap - 1, t.label)
    settle(s)
    assert.throws(() => declare(s, 'B', 'Response', choice), /Repeated Reaction/, t.label)
    pass(s)
    assert.throws(() => declare(s, 'B', 'Response', choice), /Repeated Reaction/, t.label)
    pass(s)
    if (nested) settle(s)
    assert.equal(s.stack.length, 0, t.label)
  }
})
test('Trigger Events and R11 · mandatory Innate loop terminates, next non-Innate event grants a fresh ledger', () => {
  const loop = (name: string) =>
    buy(
      name,
      'function.reaction',
      'range.any',
      'trigger.on-reaction',
      'effect.recover',
      'unique.innate',
      'restriction.automatic'
    )
  const a = fighter('A', loop('Echo'), buy('Spark', ...action))
  const b = fighter(
    'B',
    loop('Chime'),
    buy('Guard', 'function.reaction', 'range.self-only', 'trigger.on-attack', 'opposition.defend')
  )
  const s = encounter([a, b], time, 5)
  for (let n = 0; n < 2; n++) {
    declare(s, 'A', 'Spark', { targets: ['B'], critical: 'double' })
    declare(s, 'B', 'Guard', { targets: ['B'], critical: 'double' })
    const trace: string[] = []
    for (let i = 0; i < 100 && s.stack.length; i++) {
      const next = windowFor(s).required[0]
      if (!next) {
        pass(s)
        continue
      }
      assert.throws(() => pass(s), /Automatic/)
      trace.push(next.name)
      declare(s, next.actor, next.name, { ...next.commands[0], critical: 'double' })
    }
    assert.equal(s.stack.length, 0)
    assert.deepEqual(trace, ['Echo', 'Chime', 'Echo', 'Chime', 'Echo', 'Chime'])
  }
})

test('Crawl · Remove X selects automatically when targets lock and leaves flexible Remove optional', () => {
  for (const timing of [{ id: 'unique.delay' }, delayed])
    for (const defer of [false, true])
      for (const present of [false, true]) {
        const p = compile('Dispel', 100, [
          { id: 'function.action' },
          { id: 'effect.attack' },
          { id: 'damage.fire' },
          { id: 'effect.remove-specific', x: 'Hidden' },
          { id: 'effect.remove-boon' },
          timing,
          { id: 'range.any' },
        ])
        const a = fighter('A', p),
          b = fighter('B'),
          field = [a, b]
        const add = () => b.conditions.push({ kind: 'Boon', label: 'Hidden', magnitude: 3 })
        if (present) add()
        b.conditions.push({ kind: 'Boon', label: 'Boost', magnitude: 4 })
        const targets = { targets: ['B'] }
        const item = useSkill(
          field,
          a,
          p.name,
          {
            ...time,
            ...(defer ? future : targets),
            ...(timing === delayed ? {} : { delayUntil: { type: 'indefinite' as const } }),
          },
          1
        ).scheduled!
        if (!present) add()
        const at = timing === delayed ? { type: 'turnStart' as const, number: 2, owner: 'A' } : early
        const frame = release([item], item, at, field, defer ? targets : undefined)!
        finish(field, frame)
        // Hidden applies to the whole resolution snapshot, including the hit removing it.
        assert.equal(b.damage, p.total! - 1 - 3)
        assert.equal(b.conditions.find((c) => c.label === 'Hidden')?.magnitude, present || defer ? 0 : 3)
        assert.equal(b.conditions.find((c) => c.label === 'Boost')?.magnitude, 4)
      }
})
