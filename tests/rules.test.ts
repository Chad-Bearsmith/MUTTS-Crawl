import { budget, validateUniversal, remaining } from '../src/rules/creation.ts'
import {
  delay,
  due,
  beginningOfTurn,
  endOfScene,
  activated,
  availableTo,
  independentPlacement,
  restoration,
  payers,
  deploymentUse,
} from '../src/rules/timing.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  tags,
  conditions,
  chapters,
  quote,
  checkStructure,
  priceTags,
  type Binding,
} from '../src/rules/library.ts'
import {
  active,
  apply,
  adjustment,
  advance,
  priorities,
  move,
  reduce,
  resetScene,
  rollEffects,
  startPulses,
  type Condition,
} from '../src/rules/conditions.ts'
import {
  blockedByDamage,
  costOfUse,
  payUse,
  eligible,
  lockTargets,
  declaration,
  type Recipient,
} from '../src/rules/declaration.ts'
import {
  conditionFromTag,
  resolveEffect,
  occupy,
  interact,
  type Resolution,
} from '../src/rules/effects.ts'
import {
  triggers,
  react,
  affected,
  interpose,
  degrees,
  type Event,
  type Frame,
} from '../src/rules/events.ts'
import { increase, flawMagnitude, flawActive } from '../src/rules/flaws.ts'
import {
  assisting,
  group,
  learning,
  training,
  downtime,
  rest,
  improve,
  opposedExpertise,
  intervalWithoutRest,
  transfer,
} from '../src/rules/advancement.ts'
import { resolveRoll } from '../src/dice.ts'
const bind = (...ids: string[]) => ids.map((id) => ({ id }))
const recipient = (id: string, zone = 1): Recipient => ({
  id,
  zone,
  allied: true,
  threshold: 120,
  damage: 0,
  defeated: false,
  conditions: [],
})
const testBinding = (id: string): Binding => {
  const t = tags.find((t) => t.id === id)!
  const b: Binding = { id }
  for (const p of t.parameters) {
    if (p.name === 'N') b.n = 2
    if (p.name === 'Z') b.z = 'Echo'
    if (p.name === 'X')
      b.x = t.cost.expression?.includes('X Cost')
        ? {
            id:
              t.category === 'Bane'
                ? 'bane.blind'
                : t.category === 'Boon'
                  ? 'boon.hidden'
                  : 'restriction.cooldown-1',
          }
        : 'Attack'
  }
  return b
}
test('Published SRD 33 · each definition has one ID and a calculable printed cost. R13 and wrapper prices', () => {
  assert.deepEqual([tags.length, conditions.length, chapters.length], [221, 47, 22])
  for (const group of [tags, conditions, chapters])
    assert.equal(new Set(group.map((t) => t.id)).size, group.length)
  for (const t of tags) assert.ok(Number.isSafeInteger(quote(testBinding(t.id))), t.id)
  for (const n of [-1, 0, 1.1, 11, Infinity])
    assert.throws(() => quote({ id: 'restriction.charges', n }))
  assert.equal(quote({ id: 'restriction.charges', n: 10 }), -5)
  assert.equal(
    quote({ id: 'restriction.x-activation', x: { id: 'restriction.exhausting-n', n: 2 } }),
    -50
  )
  assert.equal(quote({ id: 'bane.delayed-n-x', n: 6, x: { id: 'bane.blind' } }), 5)
  assert.equal(quote({ id: 'boon.cumulative-x', x: { id: 'boon.hidden' } }), 65)
  assert.throws(() => quote({ id: 'bane.cumulative-x', x: { id: 'boon.hidden' } }))
  assert.throws(() => quote({ id: 'custom' }))
})
test('Skill Tags, R28 and Skill Stunting · cap, additional Damage, contexts, mandatory Tags and omissions', () => {
  const damage = bind('damage.fire', 'damage.acid')
  assert.equal(priceTags(damage), 15)
  assert.equal(priceTags(damage, true), 30)
  assert.equal(priceTags(bind('trigger.on-all', 'trigger.on-action')), 60)
  assert.throws(() => priceTags(bind('range.distance-1'), true))
  assert.throws(() => priceTags(bind('unique.deployment'), true))
  const set = bind(
    'function.action',
    'effect.attack',
    'range.any',
    'unique.versatile',
    'unique.ignore',
    'restriction.cooldown-1',
    'damage.acid'
  )
  checkStructure(set)
  assert.throws(() =>
    checkStructure([...set, { id: 'restriction.charges', n: 1 }, { id: 'restriction.charges', n: 4 }])
  )
  assert.throws(() => checkStructure([...set, { id: 'restriction.others' }]))
  assert.throws(() =>
    checkStructure(bind('function.expertise', 'expertise.specific', 'expertise.broad'))
  )
  assert.throws(() =>
    checkStructure(bind('function.independent', 'independent.anchored', 'independent.detached'))
  )
  assert.throws(() => declaration(set, [set[6]]))
  assert.equal(declaration(set, [set[5]]).penalty, 10)
})
test('SRD 33 · every Bane/Boon Tag maps to its published recipient condition. Apply each condition with a bound example', () => {
  const found = new Set<string>()
  for (const t of tags.filter((t) => t.category === 'Bane' || t.category === 'Boon')) {
    const { condition } = conditionFromTag(testBinding(t.id), 'Rowan', 'Move')
    const all: Condition[] = []
    apply(all, { ...condition, magnitude: 2 })
    found.add(condition.kind + condition.label)
  }
  for (const c of conditions) {
    const all: Condition[] = []
    if (c.label !== 'Fatigue') assert.ok(found.has(c.kind + c.label), c.label)
    apply(all, { kind: c.kind as Condition['kind'], label: c.label, x: 'Skill', magnitude: 3 })
    assert.equal(active(all).length, c.label === 'Erase X' ? 0 : 1, c.id)
  }
})
test('Banes & Boons · replacement, cumulative, Static, environmental, inactivation, removal and scene reset', () => {
  const all: Condition[] = []
  const boost: Condition = { kind: 'Boon', label: 'Boost', magnitude: 5 }
  apply(all, boost)
  apply(all, boost)
  apply(all, { ...boost, magnitude: 0 })
  assert.equal(active(all)[0].magnitude, 6)
  apply(all, boost, true)
  apply(all, { ...boost, static: 5 })
  assert.equal(active(all)[0].magnitude, 12)
  apply(all, { kind: 'Bane', label: 'Inactivate X', x: 'Boost', magnitude: 2 })
  reduce(all, 'Boon', 'Boost', 5)
  assert.equal(active(all).length, 1)
  reduce(all, 'Bane', 'Inactivate Boost', 2)
  assert.equal(active(all)[0].magnitude, 12)
  apply(all, { kind: 'Bane', label: 'Erase X', x: 'Boost', magnitude: 7 })
  assert.equal(active(all)[0].magnitude, 4)
  assert.equal(active(resetScene(all))[0].magnitude, 5)
  const env = { zones: [1, 2], effects: [{ ...boost, label: 'Regenerate' }], interactable: true }
  const inside = occupy([], 1, [env])
  assert.deepEqual(startPulses(inside), [{ effect: 'Recover', degrees: 5 }])
  reduce(inside, 'Boon', 'Regenerate', 5)
  assert.equal(active(inside)[0].magnitude, 5)
  interact(env, 2, env.effects[0], 21)
  assert.equal(occupy(inside, 1, [env]).length, 0)
})
test('Condition reference · priority ties, movement prevention, recurring Damage and simultaneous modifiers', () => {
  const all: Condition[] = []
  const bane = (label: string, magnitude: number, x?: string) =>
    apply(all, { kind: 'Bane', label, magnitude, x })
  bane('Compel X', 3, 'Move')
  bane('Compel X', 3, 'Attack')
  assert.deepEqual(priorities(all, 'Compel X'), ['Move', 'Attack'])
  advance(all, 'comply')
  assert.equal(active(all)[0].magnitude, 2)
  bane('Controlled by X', 3, 'A')
  bane('Controlled by X', 5, 'B')
  advance(all, 'controllerTurnOrDefeat', 'B')
  assert.deepEqual(priorities(all, 'Controlled by X'), ['A'])
  bane('Immobile', 2)
  assert.equal(move(all, -3), -1)
  assert.equal(move(all, 1), 1)
  assert.equal(bane('Recurring X', 4, 'Acid')[0].degrees, 4)
  assert.equal(startPulses(all)[0].x, 'Acid')
  bane('Hinder', 5)
  bane('Blind', 10)
  bane('Fatigue', 3)
  bane('Hinder Initiative', 6)
  assert.equal(rollEffects(all, ['Stamina'], true, true).delta, -19)
  assert.equal(rollEffects(all, ['Unerring'], true).delta, 0)
  bane('Amplify Bane', 4)
  bane('Amplify X', 3, 'Blind')
  assert.equal(adjustment(all, 'Bane', 'Blind', false), 7)
})
test('Reaction Skills · all Trigger definitions, target scope, Interpose, once per event and Innate loops', () => {
  const event: Event = {
    source: 'A',
    targets: ['B', 'C'],
    kind: 'Action',
    tags: ['Attack', 'Fire'],
    effects: [{ kind: 'Damage', label: 'Fire' }],
  }
  for (const t of tags.filter((t) => t.category === 'Trigger'))
    assert.equal(typeof triggers(t.label, event, 'Fire'), 'boolean')
  assert.ok(
    triggers('On Attack', event) && triggers('On Damage', event) && triggers('On X', event, 'Fire')
  )
  assert.ok(!triggers('On Bane', event))
  assert.deepEqual(affected(event, 'A'), ['B', 'C'])
  assert.deepEqual(interpose(event, 'C', 'D').targets, ['B', 'D'])
  assert.deepEqual(interpose(event, 'A', 'D').targets, ['D'])
  const root: Frame = { skill: 'A', event, used: [], innateEdges: [] }
  const b = react(root, 'B', event, true)
  assert.throws(() => react(root, 'B', event, true))
  assert.throws(() => react(b, 'B', event, true))
  assert.throws(() => react(react(b, 'A', event, true), 'B', event, true))
  assert.deepEqual(react(b, 'C', event, false).innateEdges, [])
})
test('Targeting · exact zones, Explosive, locked targets, Others, If Target X and wound boundaries', () => {
  const a = recipient('A'),
    b = recipient('B'),
    c = recipient('C', 3)
  const field = [a, b, c]
  const set: Binding[] = [
    ...bind('function.action', 'effect.attack', 'damage.fire', 'range.same-zone'),
    { id: 'unique.explosive-n', n: 1 },
  ]
  const candidates = eligible(set, a, field)
  assert.throws(() => lockTargets(set, a, candidates, [], [1]))
  const ids = lockTargets(set, a, candidates, [], [1], false)
  b.zone = 4
  assert.deepEqual(ids, ['B'])
  apply(b.conditions, { kind: 'Bane', label: 'Blind', magnitude: 1 })
  assert.deepEqual(
    eligible(
      [...bind('range.any', 'restriction.others'), { id: 'restriction.if-target-x', x: 'Blind' }],
      a,
      field
    ),
    [b]
  )
  for (const tag of ['Over (N×10)% Wounded', 'Under (N×10)% Wounded'])
    assert.equal(blockedByDamage(tag, 60, 120, false, 5), false)
})
test('Skill Costs · preflight, Use N X, Draining, Exhausting, charges and Critical AP waiver', () => {
  const a = recipient('A')
  const tags: Binding[] = [
    { id: 'restriction.use-n-x', x: 'Boost', n: 3 },
    { id: 'restriction.draining-n', n: 2 },
    { id: 'restriction.exhausting-n', n: 2 },
    { id: 'restriction.charges', n: 1 },
  ]
  const uses = { free: 0, count: 0, permanent: 0 }
  apply(a.conditions, { kind: 'Boon', label: 'Boost', magnitude: 4 })
  assert.throws(() => costOfUse(tags, uses, 3, a, 1))
  const cost = costOfUse(tags, uses, 3, a, 2)
  assert.equal(payUse(cost, uses, a, true), 0)
  assert.equal(active(a.conditions)[0].magnitude, 1)
  assert.equal(a.damage, 2)
  assert.throws(() => costOfUse([tags[3]], uses, 4, a, 2))
})
test('Final Degrees · per-effect adjustments, Support, opposing rolls, critical bounds, Recover and Move', () => {
  const a = recipient('A')
  const r: Resolution = {
    initial: 60,
    opposition: [6, -8],
    support: [2, -4],
    tags: [],
    own: false,
    critical: false,
  }
  apply(a.conditions, { kind: 'Boon', label: 'Reduce X', x: 'Fire', magnitude: 6 })
  resolveEffect(a, { kind: 'Damage', label: 'Fire' }, r)
  assert.equal(a.damage, 50)
  resolveEffect(a, { kind: 'Move', destination: 4 }, r)
  assert.equal(a.zone, 4)
  resolveEffect(a, { kind: 'Recover' }, r)
  assert.equal(a.damage, 0)
  assert.deepEqual(degrees(-3, true, [], 10, []), { final: 0, success: false })
  assert.equal(degrees(11, false, [5], 0, ['Weak']).final, 1)
  assert.equal(degrees(10, false, [], 6, ['Minimal']).final, 1)
})
test('Flaws · base points, inherited scope and distinct timing for N On and N When', () => {
  assert.equal(flawMagnitude(55, { id: 'flaw-bane.hinder-initiative' }, []), 10)
  assert.equal(flawActive(bind('flaw.inherited-only'), recipient('A'), false), false)
  const tags = [
    { id: 'flaw.n-on-damage', n: 5 },
    { id: 'flaw.n-when-x', x: 'Fire', n: 1 },
  ]
  assert.equal(increase(tags, { type: 'receive', kind: 'Damage', labels: ['Fire'], success: true }), 5)
  assert.equal(increase(tags, { type: 'use', labels: ['Fire'] }), 1)
})
test('Skill Advancement · Improvement dice, cumulative learning brackets, Training, Downtime and rest', () => {
  const base = bind('function.action', 'effect.attack', 'damage.fire', 'range.same-zone')
  assert.deepEqual(
    [5, 11, 98, 99].map((n) => improve(100, base, n).bp),
    [102, 103, 104, 105]
  )
  assert.equal(improve(53, bind('function.passive', 'boon.boost'), 1).magnitude, 1)
  assert.deepEqual([99, 100, 149, 150, 200].map(training), [2, 10, 10, 50, 250])
  assert.deepEqual(learning(151, 151), { wealth: 375, activities: 75 })
  assert.throws(() => learning(101, 100))
  assert.equal(downtime(resolveRoll(11, 30, 'ordinary'), 'Objective').gain, 38)
  const all: Condition[] = []
  intervalWithoutRest(all)
  intervalWithoutRest(all)
  assert.equal(active(all)[0].magnitude, 20)
  assert.equal(
    rest(all, 50, 150, () => {
      assert.equal(active(all).length, 0)
      return resolveRoll(11, 50, 'ordinary')
    }),
    0
  )
})
test('Expertise and rewards · Untrained, group contributions, ties and ownership of attached Skills', () => {
  assert.equal(assisting([null, 26]), 11)
  assert.equal(group([30, null, 70], 1), 45)
  assert.equal(
    opposedExpertise([
      { degrees: 10, total: 80 },
      { degrees: 10, total: 70 },
    ])[0].total,
    80
  )
  const rewards = [
    {
      id: 'A',
      owner: 'one',
      bindings: bind('reward-unique.transferable', 'reward-restriction.no-improvement'),
    },
    { id: 'B', owner: 'one', bindings: [{ id: 'reward-unique.attached-to-x', x: 'A' }] },
  ]
  const combat = { zones: { one: 2, two: 4 }, ap: { two: 1 }, payer: 'two' }
  assert.throws(() => transfer(rewards, 'A', 'two', combat))
  combat.zones.two = 2
  transfer(rewards, 'A', 'two', combat)
  assert.equal(combat.ap.two, 0)
  assert.deepEqual(
    rewards.map((r) => r.owner),
    ['two', 'two']
  )
})

test('Independent Skills and Deployment · split AP, Detached, Revive, Shared Only, X Summon', () => {
  assert.deepEqual(payers(3, 2, 2, false), [
    { own: 2, parent: 1 },
    { own: 1, parent: 2 },
  ])
  assert.deepEqual(payers(3, 2, 2, true), [])
  assert.equal(availableTo(['Shared Only'], false), false)
  assert.equal(availableTo(['Shared Only'], true), true)
  assert.equal(independentPlacement(['Detached'], 1, 5, true), 5)
  assert.throws(() => independentPlacement(['Summon', 'X Summon'], 1, 1, true))
  const actor = recipient('Pip')
  actor.damage = 120
  actor.defeated = true
  restoration(['Reset', 'Summon', 'Revive'], actor, 'deployment')
  assert.equal(actor.defeated, false)
  assert.equal(deploymentUse(bind('unique.deployment'), [actor], 'Rowan', false), true)
})
test('Delay, X Activation and N Free · preserve one roll, explicit activation and distinct reset timing', () => {
  const turn = { type: 'turnStart' as const, number: 4, owner: 'A' }
  const targets = ['B']
  const pending = delay('A', resolveRoll(21, 50, 'ordinary'), turn, targets)
  targets[0] = 'C'
  assert.deepEqual(pending.targets, ['B'])
  assert.equal(due(pending, { ...turn, owner: 'B' }), false)
  assert.equal(due(pending, turn), true)
  const boon: Condition = { kind: 'Boon', label: 'Boost', static: 8, magnitude: 8 }
  const set = [
    { id: 'unique.activated' },
    { id: 'restriction.x-activation', x: { id: 'restriction.cooldown-1' } },
  ]
  assert.throws(() => activated(set, [boon], true, true))
  activated(set, [boon], false, true).commit()
  const activation = activated(set, [boon], true, false)
  assert.deepEqual(activation.restriction, set[1].x)
  assert.ok(boon.inactive)
  activation.commit()
  assert.ok(!boon.inactive)
  const u = { count: 3, free: 1, permanent: 4, round: 3 }
  beginningOfTurn(u)
  assert.equal(u.free, 0)
  assert.equal(u.count, 3)
  endOfScene(u)
  assert.deepEqual(u, { count: 0, free: 0, permanent: 4 })
})

test('SRD Character Creation and Enemy Rules, R01 · keep dedicated pools separate and XXX unpriced', () => {
  assert.equal(budget('Flexible Basic').skills, 600)
  for (const power of ['Heroic', 'Legendary']) {
    for (const kind of ['Flexible', 'Well-Rounded'])
      assert.throws(() => budget(kind + ' ' + power), /No published budget/)
  }
  for (const power of ['Heroic', 'Legendary', 'Mythic']) {
    for (const kind of ['Foe', 'Elite', 'Boss'])
      assert.throws(() => budget(power + ' ' + kind), /No published budget/)
  }
  validateUniversal('Basic Elite', 100, 25)
  validateUniversal('Basic Boss', 30, 120)
  assert.throws(() => validateUniversal('Basic Foe', 10, 90))
  assert.deepEqual(
    remaining('Well-Rounded Basic', [{ pool: 'defend', bp: 100, labels: ['Defend'] }], 400),
    { skills: 500, expertise: 200, defend: 0 }
  )
  assert.throws(() => remaining('Basic Elite', [{ pool: 'expertise', bp: 125, labels: ['Attack'] }]))
  assert.equal(remaining('Basic Boss', [], 999).skills, 1200)
})
