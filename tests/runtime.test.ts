import { declare, encounter, pass, windowFor, universal } from '../src/rules/encounter.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateSkill, type Purchase } from '../src/rules/construction.ts'
import { active, nameOf } from '../src/rules/conditions.ts'
import {
  unit,
  prepare,
  refresh,
  useSkill,
  activate,
  automatic,
  finish,
  beginTurn,
  finishScene,
  deploy,
  release,
  releaseBaneOrBoon,
} from '../src/rules/runtime.ts'
import type { Binding } from '../src/rules/library.ts'
import { allowedInCrawl } from '../src/rules/bindings.ts'
import { conditions, tags, lookup } from '../src/rules/library.ts'
import {
  endTurn,
  finishUniversal,
  initiative,
  moveAdjacent,
  startTurn,
  startUniversal,
  turnOrder,
} from '../src/rules/rounds.ts'
import { generateBuild } from '../src/rules/build.ts'

const buy = (name: string, ...required: (Binding | string)[]) => generateSkill(7, { name, required })
const base = (id: string) => ({
  id,
  allied: id === 'A',
  conditions: [],
  threshold: 200,
  damage: 0,
  defeated: false,
  zone: 1,
})
const fighter = (id: string, ...skills: Purchase[]) => unit(base(id), 2, skills)
const time = { active: 'A', round: 1, turn: 1 }
const attack = { ...time, targets: ['B'] }
const cold = ['function.action', 'damage.cold', 'range.any']
test('SRD Skill Costs, R10 and Tag Variables · Use 2 Boost triggers On Use N Boost once, before resolution', () => {
  const a = fighter(
    'A',
    buy('Frost', ...cold, { id: 'restriction.use-n-x', x: 'Boost', n: 2 }),
    buy('Chime', 'function.passive', 'boon.boost', 'unique.permanent')
  )
  const b = fighter(
    'B',
    buy(
      'Dome',
      'function.reaction',
      { id: 'trigger.on-x', x: { id: 'restriction.use-n-x', x: 'Boost' } },
      'opposition.defend',
      'range.self-only',
      'restriction.automatic',
      'unique.innate'
    )
  )
  const f = [a, b],
    m = a.conditions[0].magnitude
  const { frame, total } = useSkill(f, a, 'Frost', attack, 20)
  assert.equal(a.conditions[0].magnitude, m - 2)
  assert.equal(total, a.catalog[0].purchase.total! + m)
  assert.equal(a.ap, 1)
  const [response] = automatic(f, frame!, time)
  assert.equal(response.name, 'Dome')
  const defense = useSkill(f, b, response.name, response.commands[0], 1, frame!)
  assert.equal(b.ap, 2)
  assert.throws(() => finish(f, frame!), /pending/)
  finish(f, defense.frame!, {}, frame)
  assert.equal(automatic(f, frame!, time).length, 0)
  finish(f, frame!)
  assert.equal(b.damage, Math.max(0, total - 20 - defense.roll.degrees))
  assert.equal(automatic(f, frame!, time).length, 0)
  finishScene(a)
  assert.equal(a.conditions[0].magnitude, m)
})
test('Designer Critical Failure · decline invalid uses before spending, reset Charges but retain Reward Uses', () => {
  const p = buy(
    'Seed',
    ...cold,
    'unique.undefendable',
    'unique.unerring',
    { id: 'restriction.charges', n: 1 },
    { id: 'reward.uses', n: 10 }
  )
  const a = fighter('A', p),
    b = fighter('B'),
    f = [a, b]
  const snapshot = structuredClone(a)
  assert.throws(() => useSkill(f, a, 'Seed', attack, 11), /Critical Success/)
  assert.deepEqual(a, snapshot)
  useSkill(f, a, 'Seed', attack, 100)
  assert.equal(a.ap, 0)
  assert.equal(a.mode, 0)
  a.ap = 1
  assert.throws(() => useSkill(f, a, 'Seed', attack, 50), /Charges/)
  finishScene(a)
  useSkill(f, a, 'Seed', attack, 100)
  assert.equal(a.mode, -1)
  finishScene(a)
  for (let i = 2; i < 10; i++) {
    a.ap = 1
    useSkill(f, a, 'Seed', attack, 2)
    finishScene(a)
  }
  a.ap = 2
  assert.throws(() => useSkill(f, a, 'Seed', attack, 2), /lost/)
  assert.deepEqual(a.marks, [])
})
test('SRD 33 Delayed N and Delayed N X · hold one roll and release a nested cumulative Bane once', () => {
  const p = buy(
    'Hail',
    ...cold,
    { id: 'restriction.delayed-n', n: 2 },
    {
      id: 'bane.delayed-n-x',
      n: 1,
      x: { id: 'bane.cumulative-x', x: { id: 'bane.recurring-x', x: 'Cold' } },
    }
  )
  const a = fighter('A', p),
    b = fighter('B'),
    f = [a, b]
  const { scheduled, frame, roll } = useSkill(f, a, 'Hail', attack, 1)
  assert.equal(frame, undefined)
  const q = [scheduled!]
  const at = { type: 'turnStart' as const, owner: 'A', number: 3 }
  assert.throws(() => release(q, scheduled!, { ...at, number: 2 }))
  const ready = release(q, scheduled!, at)
  assert.ok(ready)
  assert.equal(ready.event.initial, roll.degrees)
  assert.throws(() => release(q, scheduled!, at))
  const { delayed } = finish(f, ready, { turn: 3 })
  assert.equal(b.conditions.length, 0)
  assert.equal(b.damage, roll.degrees)
  const item = delayed[0]
  releaseBaneOrBoon(delayed, item, { ...at, number: 4 }, b)
  assert.equal(nameOf(b.conditions[0]), 'Recurring Cold')
  assert.equal(b.damage, roll.degrees + Math.ceil(roll.degrees / 5))
  assert.throws(() => releaseBaneOrBoon(delayed, item, { ...at, number: 4 }, b))
})
test('SRD 33 Independent Skills · X Summon, Activated, autonomous AP splits, Shared and Inherited', () => {
  const body = buy(
    'Bee',
    'function.independent',
    'independent.summon',
    { id: 'independent.autonomous-n', n: 1 },
    { id: 'independent.x-summon', x: { id: 'restriction.draining-n', n: 3 } }
  )
  const shared = generateSkill(2, {
    name: 'Rush',
    context: { independents: ['Bee'] },
    required: [...cold, 'unique.shared-only', { id: 'restriction.exhausting-n', n: 2 }],
  })
  const inherited = generateSkill(2, {
    name: 'Rust',
    context: { independents: ['Bee', 'Cog'] },
    required: ['flaw.inherited-only', 'bane.blind'],
  })
  const aura = buy('Glow', 'function.passive', 'boon.boost', 'unique.activated', {
    id: 'restriction.x-activation',
    x: { id: 'restriction.draining-n', n: 2 },
  })
  const owned = [body, shared, inherited],
    a = fighter('A', ...owned)
  const b = fighter('B'),
    c = unit({ ...base('C'), allied: true }, 0, [aura], { id: 'A', body, skills: owned })
  assert.equal(a.conditions.length, 0)
  assert.throws(() => deploy(a, c, 1, 1, 1, true), /removed/)
  deploy(a, c, undefined, 1, 1, true)
  deploy(a, c, 1, 1, 1)
  assert.equal(a.damage, 3)
  assert.equal(c.ap, 1)
  assert.deepEqual(active(c.conditions).map(nameOf), ['Blind'])
  activate(c, 'Glow', ['Boost'], true, 1)
  assert.equal(c.damage, 2)
  assert.ok(active(c.conditions).some((t) => t.label === 'Boost'))
  assert.throws(() => useSkill([a, b, c], c, 'Rush', attack, 2), /split/)
  useSkill([a, b, c], c, 'Rush', { ...attack, ownAP: 1 }, 2)
  assert.equal(c.ap, 0)
  assert.equal(a.ap, 1)
  deploy(a, c, undefined, 1, 1)
  deploy(a, c, 1, 1, 1)
  assert.equal(c.ap, 0)
  beginTurn(c, 2)
  assert.equal(c.ap, 1)
})
test('R10 · Ignore applies only the credit taken and conditional Flaws grow on success at zero', () => {
  const p = generateSkill(1, {
    name: 'Ice',
    required: [...cold, 'restriction.if-wounded', 'unique.ignore'],
    uncredited: ['If Wounded'],
  })
  const flaw = buy('Crack', 'flaw.function', 'bane.blind', { id: 'flaw.n-on-damage', n: 1 })
  const a = fighter('A', p),
    b = fighter('B', flaw)
  assert.throws(() => useSkill([a, b], a, 'Ice', attack, 2))
  const m = b.conditions[0].magnitude
  const { frame, total } = useSkill(
    [a, b],
    a,
    'Ice',
    { ...attack, omit: [p.bindings.find((b) => b.id === 'restriction.if-wounded')!] },
    p.total!
  )
  assert.equal(total, p.total)
  finish([a, b], frame!)
  assert.equal(b.damage, 0)
  assert.equal(b.conditions[0].magnitude, m + 1)
})

test('SRD 33 Banes & Boons · Crawl condition coverage excludes the three reference-only Fatigue conditions', () => {
  const seen = new Set<string>()
  const context = {
    skills: ['Strike'],

    customBanes: ['Ash'],
    customBoons: ['Light'],
  }
  const mark = (u: ReturnType<typeof fighter>) =>
    u.conditions.forEach((c) => seen.add(c.kind + '.' + c.label))
  for (const t of tags.filter(
    (t) => allowedInCrawl(t.id) && (t.category === 'Bane' || t.category === 'Boon')
  )) {
    const flaw = t.id.startsWith('flaw-bane.')
    const p = generateSkill(8, {
      name: 'Test',
      points: 200,
      required:
        flaw || (t.functions?.length === 1 && t.functions.includes('Passive'))
          ? [t.id]
          : ['function.action', 'range.any', t.id],
      context,
    })
    const a = fighter('A', p, buy('Strike', ...cold)),
      b = fighter('B')
    if (flaw || p.fn === 'Passive') {
      mark(a)
      continue
    }
    const field = [a, b]
    const { frame } = useSkill(field, a, 'Test', attack, 1)
    const { delayed } = finish(field, frame!, { turn: 1 })
    for (const item of delayed.slice())
      releaseBaneOrBoon(
        delayed,
        item,
        { type: 'turnStart', number: 1 + p.bindings.find((t) => t.n)!.n!, owner: 'A' },
        b
      )
    mark(b)
  }
  assert.deepEqual(
    conditions
      .filter((c) => !seen.has(c.kind + '.' + c.label))
      .map((c) => c.label)
      .sort(),
    ['Amplify Fatigue', 'Fatigue', 'Reduce Fatigue']
  )
})
test('SRD Combat Rules · Surprise order, Universal triggers, AP threshold, movement and Health lock', () => {
  const member = (id: string) =>
    fighter(
      id,
      generateSkill(2, { name: 'Stamina', points: 40, required: ['function.universal'] }),
      generateSkill(3, { name: 'Health', points: 60, required: ['function.universal'] })
    )
  const a = member('A'),
    b = member('B'),
    f = [a, b]
  const order = initiative(f, 30)
  assert.deepEqual(turnOrder(order, ['B']), ['B'])
  assert.deepEqual(turnOrder(order, []), [])
  assert.equal(turnOrder(order).length, 2)
  assert.equal(a.threshold, 180)
  assert.deepEqual(startTurn(f, a, 1), [])
  const frame = startUniversal(a, 'Stamina', 11)
  assert.deepEqual(frame.event.targets, ['A'])
  finishUniversal(a, frame)
  assert.equal(a.ap, 7)
  assert.throws(() => finishUniversal(a, frame))
  moveAdjacent(f, a, 2)
  assert.equal(a.ap, 6)
  endTurn(f, a)
  assert.equal(a.ap, 4)
  b.damage = 180
  b.defeated = true
  assert.deepEqual(startTurn(f, b, 1), [b])
  finishUniversal(b, startUniversal(b, 'Health', 100))
  assert.ok(b.removed && b.recoveryLocked)
  finishScene(b)
  assert.ok(!b.removed)
  finishUniversal(b, startUniversal(b, 'Health', 11))
  assert.equal(b.damage, 131)
  assert.ok(!b.defeated)
})

test('Starting Attacks execute with two AP while healthy and wounded, including both Damage choices', () => {
  for (let seed = 0; seed < 300; seed++) {
    const build = generateBuild(seed)
    const strike = build.skills[0]
    for (const tag of strike.bindings.filter((t) => t.id.startsWith('damage.'))) {
      for (const damage of [0, 30]) {
        const a = fighter('A', ...build.universal, ...build.skills),
          b = fighter('B', buy('Cold', ...cold))
        a.damage = damage
        refresh(a)
        const field = [a, b]
        const cmd = { ...attack, damage: lookup(tag.id).label }
        const ready = prepare(field, a, strike.name, cmd)
        assert.equal(ready.mode, 'advantage')
        assert.ok(ready.total > strike.total!)
        const result = useSkill(field, a, strike.name, cmd, 1)
        finish(field, result.frame!, { turn: 1 })
        assert.ok(b.damage > 0)
        assert.equal(a.ap, 1)
      }
    }
  }
})

test('R11–12 · seed replay, Automatic on initial event and on resolved success, no double spending', () => {
  const cast = buy('Ice', ...cold)
  const early = buy(
    'Shield',
    'function.reaction',
    'trigger.on-attack',
    'trigger.on-damage',
    'opposition.defend',
    'range.self-only',
    'restriction.automatic',
    'unique.innate'
  )
  const late = buy(
    'Restore',
    'function.reaction',
    'trigger.on-damage',
    'restriction.if-success',
    'effect.recover',
    'range.self-only',
    'restriction.automatic'
  )
  const start = () => encounter([fighter('A', cast), fighter('B', early, late)], time, 7)
  const run = (s: ReturnType<typeof start>) => {
    const before = structuredClone(s)
    assert.throws(() => declare(s, 'B', 'Shield', { targets: [] }))
    assert.deepEqual(s, before)
    declare(s, 'A', 'Ice', { targets: ['B'], critical: 'double' })
    assert.throws(() => pass(s), /Automatic/)
    const [first] = windowFor(s).required
    assert.equal(first.name, 'Shield')
    declare(s, 'B', first.name, { ...first.commands[0], critical: 'flair' })
    pass(s)
    pass(s)
    assert.equal(windowFor(s).required.length, 0)
    pass(s)
    assert.equal(windowFor(s).phase, 'after')
    const [second] = windowFor(s).required
    assert.equal(second?.name, 'Restore')
    declare(s, 'B', second.name, { ...second.commands[0], critical: 'flair' })
    pass(s)
    pass(s)
    pass(s)
    assert.equal(windowFor(s).phase, 'idle')
    return s
  }
  assert.deepEqual(run(start()), run(start()))
})

test('SRD Remove X and Multiremoval · ignore the penalties and Disadvantage of every selected Bane', () => {
  for (const fixed of [false, true]) {
    const p = buy(
      'Cleanse',
      'function.action',
      'range.self',
      ...(fixed
        ? [
            { id: 'effect.remove-specific', x: 'Hinder' },
            { id: 'effect.remove-specific', x: 'Misfortune' },
          ]
        : ['effect.remove-bane', 'unique.multiremoval'])
    )
    const u = fighter('A', p)
    u.conditions.push(
      { kind: 'Bane', label: 'Hinder', magnitude: 20 },
      { kind: 'Bane', label: 'Misfortune', magnitude: 10 }
    )
    if (!fixed) {
      const skip = useSkill([u], u, p.name, { ...time, targets: ['A'] }, 17)
      assert.equal(skip.total, p.total! - 20)
      assert.equal(skip.mode, 'disadvantage')
      assert.equal(skip.frame!.use.parts[0].effects.length, 0)
    }
    const remove = fixed
      ? undefined
      : { A: u.conditions.map(({ label: name, kind }) => ({ name, kind })) }
    const result = useSkill([u], u, p.name, { ...time, targets: ['A'], remove }, 17)
    assert.equal(result.total, p.total)
    assert.equal(result.mode, 'ordinary')
    assert.equal(result.roll.used, 17)
    assert.equal(result.frame!.use.parts[0].effects.length, 2)
  }
})

test('SRD Automatic and Compel · the mandatory use requires no GM instruction', () => {
  const a = fighter('A', buy('Spark', ...cold))
  const b = fighter(
    'B',
    buy(
      'Order',
      'function.reaction',
      'trigger.on-attack',
      'restriction.automatic',
      'restriction.source-only',
      { id: 'bane.compel-x', x: 'Salute' },
      'range.any'
    )
  )
  const s = encounter([a, b], time, 31)
  declare(s, 'A', 'Spark', { targets: ['B'], critical: 'double' })
  const [r] = windowFor(s).required
  assert.equal(r.name, 'Order')
  assert.throws(() => pass(s), /Automatic/)
  declare(s, 'B', 'Order', { targets: [], critical: 'double' })
  assert.deepEqual(s.stack.at(-1)?.event.targets, ['A'])
  const e = s.stack.at(-1)?.use.parts[0].effects[0].effect
  assert.equal(e && 'condition' in e && e.condition.x, 'Spend 1 AP')
})

test('Independent Tags · Revive, Reset, Detached and autonomous recovery do not duplicate AP', () => {
  const body = generateSkill(1, {
    name: 'Sigil',
    points: 400,
    required: [
      'function.independent',
      'independent.revive',
      'independent.detached',
      { id: 'independent.autonomous-n', n: 2 },
    ],
  })
  const owner = fighter('A', body)
  const child = unit(base('C'), 0, [], { id: owner.id, body, skills: [] })
  deploy(owner, child, 4, 1, 0, true)
  assert.equal(child.ap, 0)
  assert.equal(child.zone, 4)
  beginTurn(child, 1)
  assert.equal(child.ap, 2)
  child.damage = child.threshold
  child.defeated = true
  child.ap = 0
  deploy(owner, child, undefined, 3, 1)
  deploy(owner, child, 3, 3, 1)
  assert.equal(child.damage, 0)
  assert.equal(child.defeated, false)
  assert.equal(child.ap, 0)
  child.damage = 11
  finishScene(child)
  assert.equal(child.damage, 0)
})

test('SRD Health · successful recovery during the turn unlocks Stamina exactly once', () => {
  const health = generateSkill(8, { name: 'Health', points: 100, required: ['function.universal'] })
  const stamina = generateSkill(8, { name: 'Stamina', points: 100, required: ['function.universal'] })
  const a = fighter('A', health, stamina)
  const b = fighter(
    'B',
    buy(
      'Rekindle',
      'function.reaction',
      'trigger.on-health',
      'effect.recover',
      'unique.resuscitate',
      'range.any'
    )
  )
  a.damage = 15
  a.defeated = true
  a.ap = 0
  const s = encounter([a, b], time, 1)
  s.stamina = false
  s.recovery.add(a.id)
  assert.ok(!windowFor(s).stamina)
  universal(s, 'A', 'Health')
  declare(s, 'B', 'Rekindle', { targets: ['A'], critical: 'double' })
  pass(s)
  pass(s)
  pass(s)
  pass(s)
  assert.ok(!a.defeated && windowFor(s).stamina)
  universal(s, 'A', 'Stamina')
  pass(s)
  pass(s)
  assert.throws(() => universal(s, 'A', 'Stamina'))
})
