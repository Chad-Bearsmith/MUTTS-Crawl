// Published SRD 42, Damage & Defeat, Trigger Events, Automatic and R12.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defeatThreshold } from '../src/dice.ts'
import { reactionWindow, reactionTarget } from '../src/rules/events.ts'
import { blockedByDamage, type Recipient } from '../src/rules/declaration.ts'
import { declareUse, rolledUse, resolveUse, chooseTargets } from '../src/rules/resolution.ts'
import { compile } from '../src/rules/construction.ts'
import { combat, stepCombat } from '../src/rules/combat.ts'
import { decision } from '../src/encounters/decisions.ts'
import { exampleSetup } from './workshop.ts'
import { journey } from '../src/journey/journey.ts'
import { decodeState, encodeState } from '../src/journey/direct.ts'
import { checksum, pack, unpack } from '../src/journey/stateCodec.ts'

const actor = (id: string): Recipient => ({
  id,
  allied: id === 'A',
  zone: 3,
  damage: 0,
  threshold: 200,
  defeated: false,
  conditions: [],
})
const bind = (...ids: string[]) => ids.map((id) => ({ id }))
const roll = (degrees: number) => ({ degrees, critical: false })
const attack = bind('function.action', 'effect.attack', 'damage.piercing', 'bane.blind', 'range.any')

test('42 · effective Health ×5 and inclusive Wounded gates on either side of 70%', () => {
  assert.equal(defeatThreshold(-10), 0)
  const threshold = defeatThreshold(40)
  assert.equal(threshold, 200)
  for (const damage of [139, 140, 141]) {
    assert.equal(blockedByDamage('Over (N×10)% Wounded', damage, threshold, false, 7), damage < 140)
    assert.equal(blockedByDamage('Under (N×10)% Wounded', damage, threshold, false, 7), damage > 140)
  }
  const j = journey(32, 0)
  const saved = encodeState(j)
  const restored = decodeState(saved)
  for (const u of restored.party.field) {
    const hp = u.body ?? u.catalog.find((i) => i.purchase.name === 'Health')!.purchase
    assert.equal(u.threshold, 5 * hp.total!)
  }
  const { generator, state } = JSON.parse(saved)
  const old = { version: 'journey-v19', generator, state }
  assert.throws(() => decodeState(JSON.stringify({ ...old, checksum: checksum(JSON.stringify(old)) })))
})

test('42 · mixed Attack, reverse order, bound On X, initial roll, delayed targets and recipients', () => {
  const [a, b, c] = ['A', 'B', 'C'].map(actor),
    field = [a, b, c]
  b.conditions.push({ kind: 'Boon', label: 'Reduce X', x: 'Piercing', magnitude: 15 })
  c.conditions.push({ kind: 'Boon', label: 'Reduce X', x: 'Blind', magnitude: 15 })
  const use = declareUse([...attack, { id: 'unique.n-targets', n: 2 }], a, field, {
    targets: ['B', 'C'],
  })
  const f = rolledUse(use, 'Thorn', roll(10))
  const has = (t: string, outcome: string, id: string) =>
    reactionTarget(f.event, [t, 'If ' + outcome], a.id, id)
  assert.equal(has('On Damage', 'Success', 'B'), false)
  assert.equal(has('On Damage', 'Initial Success', 'B'), true)
  resolveUse(f, field, { order: { B: [1, 0] } })
  for (const t of ['On Bane', 'On Damage']) {
    const pass = t === 'On Bane' ? 'B' : 'C',
      fail = pass === 'B' ? 'C' : 'B'
    assert(has(t, 'Success', pass))
    assert(!has(t, 'Failure', pass))
    assert(!has(t, 'Success', fail))
    assert(has(t, 'Failure', fail))
    assert(has(t, 'Success', 'A') && has(t, 'Failure', 'A'))
  }
  assert(has('On Attack', 'Success', 'B') && has('On Attack', 'Failure', 'B'))
  assert(!reactionTarget(f.event, ['On Damage', 'On Move', 'If Success'], 'A', 'B'))
  const react = [
    ...bind('function.reaction', 'restriction.if-success', 'effect.recover', 'range.any'),
    { id: 'trigger.on-x', x: { id: 'damage.piercing' } },
  ]
  assert.throws(() => declareUse(react, a, field, { targets: ['B'] }, f.event))
  const pending = declareUse(
    [...react, { id: 'unique.delay' }],
    a,
    field,
    { targets: [] },
    f.event,
    [],
    true
  )
  const resumed = unpack(JSON.parse(JSON.stringify(pack(pending)))) as typeof pending
  assert.deepEqual(resumed, pending)
  assert.throws(() => chooseTargets(resumed, a, field, { targets: ['B'] }))
  assert.deepEqual(
    chooseTargets(resumed, a, field, { targets: ['C'] }).parts.map((p) => p.id),
    ['C']
  )
})

test('42 · zero degrees succeeds and automatic self recovery needs the named Damage result', () => {
  for (const n of [10, 11]) {
    const [a, b] = ['A', 'B'].map(actor),
      field = [a, b]
    b.conditions.push({ kind: 'Boon', label: 'Reduce X', x: 'Piercing', magnitude: n })
    const f = rolledUse(declareUse(attack, a, field, { targets: ['B'] }), 'Thorn', roll(10))
    resolveUse(f, field)
    const drain = () =>
      declareUse(
        [
          ...bind(
            'function.reaction',
            'restriction.automatic',
            'restriction.if-success',
            'effect.recover',
            'range.self-only'
          ),
          { id: 'trigger.on-x', x: { id: 'damage.piercing' } },
        ],
        a,
        field,
        { targets: [] },
        f.event
      )
    if (n === 10) assert.equal(drain().parts[0].id, 'A')
    else assert.throws(drain)
    assert(reactionWindow(f.event, ['On Bane', 'If Success'], 'A'))
  }
})

test('42 · Automatic Move uses the final result and available board, with deterministic ties', () => {
  for (const [zone, dos, expected] of [
    [3, 0, 3],
    [3, 1, 2],
    [3, 26, 1],
    [1, 120, 5],
    [5, 75, 2],
    [2, -1, 2],
  ]) {
    const a = actor('A'),
      b = actor('B'),
      field = [a, b]
    a.zone = zone
    const parent = rolledUse(declareUse(attack, b, field, { targets: ['A'] }), 'Thorn', roll(10))
    const guard = bind(
      'function.reaction',
      'trigger.on-attack',
      'opposition.defend',
      'effect.move',
      'restriction.automatic',
      'range.self-only'
    )
    const f = rolledUse(
      declareUse(guard, a, field, { targets: [] }, parent.event),
      'Slip',
      roll(dos),
      parent
    )
    resolveUse(f, field, {}, parent)
    assert.equal(a.zone, expected)
  }
})

test('42 · required Innate Defend at zero AP resolves both a Critical and movement without a prompt', () => {
  const spec = exampleSetup(0)
  spec.player.skills[1] = compile(
    'Slip',
    180,
    bind(
      'function.reaction',
      'trigger.on-attack',
      'opposition.defend',
      'effect.move',
      'unique.innate',
      'restriction.automatic',
      'restriction.reactive',
      'range.self-only'
    )
  )
  let c = combat(spec)
  while (c.stage === 'deploy') {
    const d = decision(c)
    c = stepCombat(c, d.auto ?? d.options[0].cmd)
  }
  const enemy = c.state.field.find((u) => !u.allied)!.id
  const player = c.state.field[0]
  player.zone = 3
  player.ap = 0
  c.stage = 'turn'
  c.state.time = { round: 1, turn: 1, active: enemy }
  c.state.ended = false
  c.state.rng = 65 // Next die is 11.
  c.state.stack.push(
    rolledUse(
      {
        source: enemy,
        tags: ['Action', 'Attack', 'Fire', 'Any'],
        penalty: 0,
        parts: [{ id: 'player', effects: [{ effect: { kind: 'Damage', label: 'Fire' } }] }],
      },
      JSON.stringify([enemy, 'Probe']),
      roll(30)
    )
  )
  const required = decision(c).auto
  assert(required?.type === 'use' && required.name === 'Slip')
  c = stepCombat(c, required)
  const critical = decision(c).auto
  assert(critical?.type === 'critical' && critical.effect === 'double')
  c = stepCombat(c, critical)
  const pass = decision(c).auto
  assert(pass?.type === 'pass')
  c = stepCombat(c, pass)
  assert.equal(c.state.field[0].zone, 1)
  assert.equal(c.state.field[0].ap, 0)
  const guard = c.state.stack.at(-1)!
  const restored = unpack(JSON.parse(JSON.stringify(pack(c)))) as typeof c
  assert.deepEqual(decision(restored), decision(c))
  assert(reactionWindow(guard.event, ['On Move', 'If Success'], enemy))
  assert(reactionWindow(guard.event, ['On Defend', 'If Success'], enemy))
  assert(!reactionWindow(guard.event, ['On Move', 'If Failure'], enemy))
})

test('42 · a named Remove checks its own selection, even when another removal succeeds', () => {
  const a = actor('A'),
    b = actor('B'),
    field = [a, b]
  b.conditions.push(
    { kind: 'Bane', label: 'Blind', magnitude: 1 },
    { kind: 'Boon', label: 'Boost', magnitude: 4 },
    { kind: 'Bane', label: 'Reduce Remove X', x: 'Blind', magnitude: 30 }
  )
  const f = rolledUse(
    declareUse(
      [
        ...bind('function.action', 'range.any', 'effect.remove-boon'),
        { id: 'effect.remove-specific', x: 'Blind' },
      ],
      a,
      field,
      { targets: ['B'], remove: { B: [{ kind: 'Boon', name: 'Boost' }] } }
    ),
    'Dispel',
    roll(15)
  )
  resolveUse(f, field, { order: { B: [1, 0] } })
  const reaction = (gate: string) =>
    declareUse(
      [
        ...bind('function.reaction', 'range.self-only', 'effect.recover', gate),
        { id: 'trigger.on-remove-x', x: { id: 'bane.blind' } },
      ],
      a,
      field,
      { targets: ['A'] },
      f.event
    )
  assert(reactionWindow(f.event, ['On Remove Boon', 'If Success'], 'A'))
  assert(!reactionWindow(f.event, ['On Remove Boon', 'If Failure'], 'A'))
  assert.throws(() => reaction('restriction.if-success'))
  assert.equal(reaction('restriction.if-failure').parts[0].id, 'A')
})

test('42 · Automatic resolves every eligible Move, including restrained and anchored recipients', () => {
  const a = actor('A'),
    b = actor('B'),
    c = { ...actor('C'), body: { labels: ['Anchored'] } }
  b.conditions.push({ kind: 'Bane', label: 'Immobile', magnitude: 1 })
  const field = [a, b, c]
  const parent = rolledUse(
    declareUse([...attack, { id: 'unique.n-targets', n: 2 }], a, field, { targets: ['B', 'C'] }),
    'Volley',
    roll(15)
  )
  const retreat = bind(
    'function.reaction',
    'trigger.on-attack',
    'restriction.automatic',
    'effect.move',
    'range.any'
  )
  const f = rolledUse(
    declareUse(retreat, a, field, { targets: [] }, parent.event),
    'Ripple',
    roll(40),
    parent
  )
  assert.deepEqual(f.event.targets, ['A', 'B', 'C'])
  resolveUse(f, field, {}, parent)
  assert.deepEqual(
    field.map((t) => t.zone),
    [1, 4, 3]
  )
  assert.equal(b.conditions[0].magnitude, 0)
})
