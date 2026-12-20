import { exampleSetup } from './workshop.ts'
import { generateSkill } from '../src/rules/construction.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { enemyPackages, generateEnemy } from '../src/rules/build.ts'
import { budget, validateUniversal } from '../src/rules/creation.ts'
import {
  combat,
  setup,
  stepCombat,
  replayCombat,
  deploymentZones,
  previewUse,
  type Combat,
  type Input,
} from '../src/rules/combat.ts'
import { decide, simulate } from '../src/rules/simulation.ts'
import { windowFor, settleCompel } from '../src/rules/encounter.ts'
function play(c: Combat, n: number) {
  for (let i = 0; i < n; i++) c = stepCombat(c, decide(c))
  return c
}
function start(seed: number, surprise: string[] = []) {
  return combat({ ...exampleSetup(seed), surprise })
}
test('SRD 33 Enemy Rules · all Enemy budgets reserve dedicated Expertise, no redistribution', () => {
  for (const tier of enemyPackages)
    for (let seed = 0; seed < 50; seed++) {
      const b = generateEnemy(seed, tier),
        pool = budget(tier)
      assert.deepEqual(generateEnemy(seed, tier), b)
      validateUniversal(tier, b.universal[0].points, b.universal[1].points)
      const flaws = b.skills.filter((p) => p.fn === 'Flaw'),
        paid = b.skills.filter((p) => p.fn !== 'Flaw')
      assert.equal(
        flaws.reduce((n, p) => n + p.points, 0),
        pool.flaws
      )
      assert.equal(
        paid.reduce((n, p) => n + p.points, 0),
        pool.skills + pool.flaws
      )
      assert.ok(paid.every((p) => p.points <= pool.limit && p.points >= 100))
      assert.ok(b.skills.every((p) => !p.labels.includes('Expertise')))
    }
})
test('SRD Combat Rules · initiative gates placement, all five zones blocked permits any, default skips Surprise', () => {
  let c = start(3)
  assert.throws(() => stepCombat(c, { type: 'end' }))
  c = stepCombat(c, { type: 'deploy', zone: 3 })
  assert.throws(() => stepCombat(c, { type: 'deploy', zone: 3 }))
  assert.deepEqual(deploymentZones(c), [1, 2, 4, 5])
  const t = play(c, 3)
  assert.equal(t.state.time.round, 3)
  assert.equal(t.state.time.active, t.order[0].id)
  assert.ok(windowFor(t.state).stamina)
  assert.throws(() => stepCombat(t, { type: 'end' }), /Pending/)
  const spec = exampleSetup(3)
  spec.enemies = Array.from({ length: 5 }, (_, i) => ({ ...spec.enemies[0], id: 'foe' + i }))
  c = combat(spec)
  c.state.time.active = 'player'
  c.state.field.filter((u) => !u.allied).forEach((u, i) => (u.zone = i + 1))
  assert.deepEqual(deploymentZones(c), [1, 2, 3, 4, 5])
})
test('Designer timing · Autonomous starts at zero, first grant on owner Surprise or normal turn', () => {
  for (const surprise of [['player'], ['enemy'], []]) {
    let c = play(start(14, surprise), 3)
    const child = () => c.state.field.find((u) => u.owner === 'player')!
    assert.equal(child().ap, 0)
    assert.equal(child().grantTurn, undefined)
    c = play(c, 1)
    assert.equal(c.state.time.round, surprise.length ? 2 : 3)
    if (surprise.length) assert.equal(c.state.time.active, surprise[0])
    while (c.state.time.active !== 'player') {
      assert.equal(child().ap, 0)
      c = play(c, 1)
      if (!c.state.stack.length && !windowFor(c.state).stamina) c = stepCombat(c, { type: 'end' })
    }
    assert.equal(child().grantTurn, 1)
    assert.equal(child().ap, 1)
    c = play(c, 3)
    const a: Input = {
      type: 'use',
      id: child().id,
      name: 'Tin Chorus',
      choice: { targets: ['enemy'], ownAP: 1 },
    }
    assert.throws(() => previewUse(c, { ...a, choice: { targets: ['enemy'], ownAP: 0 } }))
    const ap = c.state.field[0].ap
    c = stepCombat(c, a)
    if (c.critical) c = play(c, 1)
    assert.equal(child().ap, 0)
    assert.equal(c.state.field[0].ap, ap)
  }
})
test('SRD Deployment · once at round end for self, no AP, Reactions or late deployment', () => {
  let c = play(start(1), 2)
  const a: Input = { type: 'use', id: 'player', name: 'Cloud Step', choice: { targets: ['player'] } }
  assert.equal(previewUse(c, a).ap, 0)
  assert.throws(() => stepCombat(c, { ...a, name: 'Starfall', choice: { targets: ['enemy'] } }))
  c = stepCombat(c, a)
  if (c.critical) c = play(c, 1)
  assert.equal(c.state.field[0].ap, 0)
  const guard = c.state.field
    .find((u) => u.id === 'enemy')!
    .catalog.find(({ purchase }) => purchase.labels.includes('Defend'))!.purchase
  assert.throws(() =>
    stepCombat(c, { type: 'use', id: 'enemy', name: guard.name, choice: { targets: ['enemy'] } })
  )
  c = play(c, 2)
  assert.throws(() => stepCombat(c, a))
  c = play(c, 2)
  assert.equal(c.state.time.round, 3)
  assert.throws(() => stepCombat(c, { type: 'deploy', zone: 2 }))
})
test('Skill Costs · preview spends nothing, Critical locks a roll and pending decision replays from inputs', () => {
  const spec = { ...exampleSetup(56), surprise: ['player'] }
  const c = play(combat(spec), 7)
  const rng = c.state.rng,
    ap = c.state.field[0].ap
  const a: Input = { type: 'use', id: 'player', name: 'Starfall', choice: { targets: ['enemy'] } }
  assert.equal(previewUse(c, a).ap, 1)
  assert.equal(c.state.rng, rng)
  const pending = stepCombat(c, a)
  assert.deepEqual(pending.critical?.roll, { used: 44, degrees: 6, critical: true })
  assert.throws(() => stepCombat(pending, { type: 'end' }), /Critical/)
  assert.throws(() => stepCombat(pending, { type: 'critical', effect: 'own' }))
  const free = stepCombat(pending, { type: 'critical', effect: 'free' })
  const double = stepCombat(pending, { type: 'critical', effect: 'double' })
  assert.equal(free.state.rng, double.state.rng)
  assert.notEqual(double.state.rng, rng)
  assert.equal(free.state.field[0].ap, ap)
  assert.equal(double.state.field[0].ap, ap - 1)
  assert.equal(double.state.stack[0].event.initial, 12)
  assert.equal(free.state.stack[0].event.initial, 6)
  assert.equal(pending.state.rng, rng)
})
test('SRD Enemy Defeat · remove and lock immediately, no Improvement, one defeat choice with separate recovery', () => {
  const spec = exampleSetup(1, 'Basic Elite')
  const { commands } = simulate(spec)
  const c = replayCombat(spec, JSON.parse(JSON.stringify(commands.slice(0, -1))))
  assert.equal(c.stage, 'defeat')
  const offer = c.offer!
  assert.equal(offer.fn, 'Flaw')
  assert.equal(offer.points, 55)
  const death = stepCombat(c, { type: 'death' })
  assert.deepEqual(stepCombat(death, { type: 'cancel' }), c)
  assert.equal(stepCombat(death, { type: 'confirm' }).stage, 'dead')
  const alive = stepCombat(c, { type: 'accept' })
  assert.ok(alive.state.field[0].defeated)
  assert.deepEqual(alive.player.skills.at(-1), offer)
  assert.throws(() => stepCombat(alive, { type: 'accept' }))
  assert.equal(c.player.skills.length, 6)
  const { combat: w } = simulate(exampleSetup(23))
  assert.equal(w.stage, 'won')
  const e = w.state.field.find((t) => !t.allied)!
  assert.ok(e.removed && e.recoveryLocked && e.defeated)
  assert.equal(e.damage, e.threshold)
  assert.equal(e.ap, 0)
  assert.deepEqual(e.marks, [])
})
test('Combat Rules, Trigger Events · deterministic complete duels including Independent and nested windows', () => {
  const seen = new Set<string>()
  for (const seed of [...Array.from({ length: 20 }, (_, i) => i), 23, 66, 172, 222]) {
    for (const tier of enemyPackages) {
      const spec = setup(seed, tier)
      const { combat: c, commands } = simulate(spec)
      seen.add(c.stage)
      assert.deepEqual(replayCombat(spec, JSON.parse(JSON.stringify(commands))), c)
      assert.ok(commands.length < 2000)
      assert.equal(c.state.stack.length, 0)
    }
  }
  assert.deepEqual(seen, new Set(['won', 'survived']))
})

test('Banes, R24 · Control, Compel and Disable before and after spending AP', () => {
  let c = play(start(1, ['player']), 7)
  const actor = () => c.state.field[0]
  actor().conditions.push(
    { kind: 'Bane', label: 'Disable X', x: 'Starfall', magnitude: 2 },
    { kind: 'Bane', label: 'Controlled by X', x: 'enemy', magnitude: 2 },
    { kind: 'Bane', label: 'Compel X', x: 'Restore Starfall', magnitude: 2 },
    { kind: 'Bane', label: 'Compel X', x: 'Restore Cloud Step', magnitude: 1 }
  )
  const ap = actor().ap
  const a: Input = { type: 'reduceDisable', id: 'player', skill: 'Starfall' }
  const b: Input = {
    type: 'use',
    id: 'player',
    name: 'Starfall',
    choice: { targets: ['enemy'], controller: 'enemy' },
  }
  settleCompel(c.state)
  assert.equal(actor().ap, ap - 1)
  assert.throws(() => stepCombat(c, a), /Controller/)
  c = stepCombat(c, { ...a, controller: 'enemy', forced: true })
  assert.deepEqual(
    actor()
      .conditions.filter((d) => d.kind === 'Bane')
      .map((d) => d.magnitude),
    [1, 1, 1, 0]
  )
  assert.throws(() => previewUse(c, b), /Disabled/)
  c = stepCombat(c, { ...a, controller: 'enemy', forced: true })
  assert.equal(actor().ap, ap - 3)
  assert.throws(() => stepCombat(c, a), /Disable/)
  assert.equal(previewUse(c, { ...b, choice: { targets: ['enemy'] } }).ap, 1)
})
test('Summon · explicit placement, withdrawal suspends conditions and releases control', () => {
  let c = start(222, ['player'])
  if (c.state.time.active !== 'player') c = play(c, 1)
  assert.throws(
    () => stepCombat(c, { type: 'deploy', zone: deploymentZones(c)[0] }),
    /Choose Independent/
  )
  const id = 'player/Bell Wisp'
  const child = () => c.state.field.find((u) => u.id === id)!
  const zone = deploymentZones(c)[0]
  c = stepCombat(c, { type: 'deploy', zone, independents: { [id]: null } })
  while (c.stage !== 'turn') c = play(c, 1)
  assert.ok(child().removed)
  c = play(c, 3)
  const use: Input = { type: 'use', id, name: 'Tin Chorus', choice: { targets: ['enemy'] } }
  assert.throws(() => previewUse(c, use))
  c = stepCombat(c, { type: 'summon', id, zone })
  assert.equal(previewUse(c, use).ap, 1)
  child().conditions.push({ kind: 'Bane', label: 'Disable X', x: 'Tin Chorus', magnitude: 2 })
  c.state.field[0].conditions.push({ kind: 'Bane', label: 'Controlled by X', x: id, magnitude: 1 })
  c = stepCombat(c, { type: 'summon', id, zone: null, controller: id })
  assert.equal(c.state.field[0].conditions.at(-1)?.magnitude, 0)
  c = stepCombat(c, { type: 'end' })
  assert.equal(child().conditions.at(-1)?.magnitude, 2)
})

test('Designer ruling · [On Move] before an unrolled AP move, [If Failure] after Immobile prevents it', () => {
  const spec = { ...exampleSetup(1), surprise: ['player'] }
  const reaction = (name: string, restriction?: string) =>
    generateSkill(4, {
      name,
      points: 100,
      required: [
        'function.reaction',
        'trigger.on-move',
        'effect.recover',
        'range.self-only',
        ...(restriction ? [restriction] : []),
      ],
    })
  spec.player.skills.push(
    reaction('Before'),
    reaction('Miss', 'restriction.if-failure'),
    reaction('Hit', 'restriction.if-success'),
    reaction('Initial', 'restriction.if-initial-failure')
  )
  const origin = play(combat(spec), 7)
  const pc = origin.state.field[0]
  const move: Input = { type: 'move', id: pc.id, zone: pc.zone + 1 }
  const check = (c: Combat, name: string) =>
    previewUse(c, { type: 'use', id: pc.id, name, choice: { targets: [pc.id] } })
  for (const blocked of [true, false]) {
    const base = structuredClone(origin)
    if (blocked) base.state.field[0].conditions.push({ kind: 'Bane', label: 'Immobile', magnitude: 2 })
    let c = stepCombat(base, move)
    assert.equal(c.state.field[0].zone, pc.zone)
    assert.equal(c.state.field[0].ap, pc.ap - 1)
    assert.equal(c.state.rng, base.state.rng)
    assert.equal(c.state.stack[0].event.initial, undefined)
    assert.equal(check(c, 'Before').ap, 1)
    for (const name of ['Initial', 'Hit', 'Miss']) assert.throws(() => check(c, name))
    c = stepCombat(c, { type: 'pass' })
    assert.equal(c.state.field[0].zone, blocked ? pc.zone : pc.zone + 1)
    if (blocked) assert.equal(c.state.field[0].conditions.at(-1)?.magnitude, 1)
    assert.equal(check(c, blocked ? 'Miss' : 'Hit').ap, 1)
    assert.throws(() => check(c, blocked ? 'Hit' : 'Miss'))
    assert.throws(() => check(c, 'Initial'))
    c = stepCombat(c, { type: 'pass' })
    assert.equal(c.state.stack.length, 0)
    assert.equal(c.state.field[0].ap, pc.ap - 1)
  }
})

test('Crawl ruling · a delayed Bane or Boon waits for a withdrawn Summon and applies exactly once on redeployment', () => {
  for (const id of ['bane.blind', 'boon.hidden', 'bane.recurring-x', 'bane.immobile']) {
    const pair = id === 'bane.immobile'
    const t = id === 'bane.recurring-x' ? { id, x: 'Fire' } : { id }
    const spec = { ...exampleSetup(222), surprise: ['player'] }
    const name = 'Toll'
    spec.player.skills.push(
      generateSkill(1, {
        name,
        points: 200,
        required: [
          'function.action',
          'range.any',
          { id: id.startsWith('bane') ? 'bane.delayed-n-x' : 'boon.delayed-n-x', n: 1, x: t },
          ...(pair ? [{ id: 'boon.delayed-n-x', n: 1, x: { id: 'boon.hidden' } }] : []),
        ],
      })
    )
    let c = combat(spec)
    const inputs: Input[] = []
    function run(input: Input) {
      inputs.push(input)
      c = stepCombat(c, input)
    }
    const child = 'player/Bell Wisp'
    const who = () => c.state.field.find((u) => u.id === child)!
    const zone = () => c.state.field[0].zone
    const ready = () =>
      c.stage === 'turn' &&
      c.state.time.active === 'player' &&
      !c.state.stack.length &&
      !windowFor(c.state).stamina &&
      !c.state.jobs.length
    while (!ready() && inputs.length < 20) run(decide(c))
    assert.ok(!who().removed)
    run({ type: 'use', id: 'player', name, choice: { targets: [child] } })
    while (c.critical || c.state.stack.length) run(decide(c))
    const magnitude = c.state.conditions[0].rolled.condition.magnitude
    run({ type: 'summon', id: child, zone: null })
    run({ type: 'end' })
    while (!ready() && inputs.length < 60) {
      const next = decide(c)
      run(next.type === 'use' ? { type: 'end' } : next)
    }
    assert.ok(ready())
    assert.equal(c.state.suspended.length, pair ? 2 : 1)
    assert.equal(c.state.suspended[0].item.rolled.condition.magnitude, magnitude)
    assert.equal(c.state.conditions.length, 0)
    const rng = c.state.rng
    const withdrawn = c
    run({ type: 'summon', id: child, zone: zone() })
    assert.equal(c.state.rng, rng)
    assert.equal(c.state.suspended.length, 0)
    if (pair) {
      assert.equal(c.state.jobs.length, 2)
      assert.throws(() => stepCombat(c, { type: 'end' }), /Pending/)
      run({ type: 'resolve', index: 1 })
      assert.ok(who().conditions.some((c) => c.label === 'Hidden'))
      run({ type: 'resolve', index: 0 })
    }
    const label = pair
      ? 'Immobile'
      : id === 'bane.blind'
        ? 'Blind'
        : id === 'boon.hidden'
          ? 'Hidden'
          : 'Recurring X'
    const copies = () => who().conditions.filter((c) => c.label === label && c.static === undefined)
    assert.equal(copies()[0].magnitude, magnitude)
    if (id === 'bane.recurring-x') {
      assert.equal(c.state.jobs.length, 1)
      run({ type: 'resolve', index: 0 })
      run({ type: 'pass' })
      run({ type: 'pass' })
    }
    run({ type: 'summon', id: child, zone: null })
    run({ type: 'summon', id: child, zone: zone() })
    assert.equal(copies().length, 1)
    assert.equal(copies()[0].magnitude, magnitude)
    assert.deepEqual(replayCombat(spec, JSON.parse(JSON.stringify(inputs))), c)
    const end = structuredClone(withdrawn)
    end.state.field.find((u) => !u.allied)!.defeated = true
    const won = stepCombat(end, { type: 'end' })
    assert.equal(won.stage, 'won')
    assert.equal(won.state.suspended.length, 0)
  }
})

test('X Activation and Autonomous · enabling two Boons charges once, enforces an explicit split and separate controller permissions', () => {
  const spec = { ...exampleSetup(14), surprise: ['player'] }
  spec.player.skills[spec.player.skills.findIndex((p) => p.fn === 'Independent')] = generateSkill(4, {
    name: 'Bell Wisp',
    points: 200,
    required: ['function.independent', { id: 'independent.autonomous-n', n: 1 }],
  })
  const aura = generateSkill(6, {
    name: 'Aurora',
    independent: true,
    points: 150,
    required: [
      'function.passive',
      'boon.hidden',
      'boon.boost',
      'unique.activated',
      { id: 'restriction.x-activation', x: { id: 'restriction.exhausting-n', n: 2 } },
    ],
  })
  spec.player.independent[0].skills.push(aura)
  const id = 'player/Bell Wisp'
  let c = combat(spec)
  for (let i = 0; i < 7; i++) {
    const a = decide(c)
    if (a.type === 'deploy' && c.state.time.active === 'player') a.activated = { [id]: { Aurora: [] } }
    c = stepCombat(c, a)
  }
  const [p, u] = c.state.field
  const cmd: Input = { type: 'activate', id, name: 'Aurora', boons: ['Boost', 'Hidden'], enable: true }
  assert.throws(() => stepCombat(c, cmd), /split/)
  p.conditions.push({ kind: 'Bane', label: 'Controlled by X', x: 'enemy', magnitude: 3 })
  assert.throws(() => stepCombat(c, { ...cmd, ownAP: 1 }), /permission/)
  const next = stepCombat(c, { ...cmd, ownAP: 1, payerController: 'enemy' })
  assert.equal(next.state.field[0].ap, p.ap - 1)
  assert.equal(next.state.field[1].ap, u.ap - 1)
  const off = stepCombat(next, { ...cmd, enable: false })
  assert.equal(off.state.field[0].ap, p.ap - 1)
  assert.equal(off.state.field[1].ap, 0)
})

test('SRD Deployment · AI declares Activated Boons and respects compulsory inactivation', () => {
  const spec = exampleSetup(0)
  for (const [i, build] of [spec.player, spec.enemies[0].build].entries()) {
    const passive = generateSkill(5, {
      name: 'Mist',
      points: 100,
      required: [
        'function.passive',
        'boon.hidden',
        'unique.activated',
        ...(i ? [{ id: 'restriction.x-activation', x: { id: 'restriction.charges', n: 1 } }] : []),
      ],
    })
    build.skills[3] = passive
  }
  const placed = play(combat(spec), 2)
  for (const u of placed.state.field) {
    const condition = u.conditions.find((c) => c.origin === 'Mist')!
    assert.equal(condition.off, !u.allied)
  }
  const { commands, combat: result } = simulate(spec)
  assert.deepEqual(replayCombat(spec, JSON.parse(JSON.stringify(commands))), result)
})

test('Crawl Compel · no GM instruction or action, pay once per turn, reduce all, replay', () => {
  const spec = { ...exampleSetup(1), surprise: ['player'] }
  const baseline = play(combat(spec), 7)
  for (const [i, x] of ['Kneel', 'Open the door'].entries()) {
    spec.player.skills.push(
      generateSkill(i, {
        name: 'Urge ' + i,
        purpose: 'Flaw',
        points: 90,
        required: [{ id: 'bane.compel-x', x }],
      })
    )
  }
  const commands: Input[] = []
  let c = combat(spec)
  const next = () => {
    const cmd = decide(c)
    commands.push(cmd)
    c = stepCombat(c, cmd)
  }
  while (commands.length < 7) next()
  const actor = () => c.state.field[0]
  assert.equal(actor().ap, baseline.state.field[0].ap - 1)
  assert.deepEqual(
    actor()
      .conditions.filter((t) => t.label === 'Compel X')
      .map((t) => t.magnitude),
    [13, 13]
  )
  assert.ok(!commands.some((a) => a.type === 'use' || a.type === 'move'))
  assert.equal(c.state.rng, baseline.state.rng)
  settleCompel(c.state)
  assert.equal(actor().ap, baseline.state.field[0].ap - 1)
  assert.deepEqual(replayCombat(spec, JSON.parse(JSON.stringify(commands))), c)
  assert.throws(() => stepCombat(c, { type: 'compel', id: 'player', payer: 'player' }))
  assert.throws(() => generateSkill(1, { required: [{ id: 'bane.compel-x', x: 'Bow] [Attack' }] }))
})
test('Crawl Compel · preserve the legal AP payer choice for an Autonomous Independent', () => {
  const spec = { ...exampleSetup(14), surprise: ['player'] }
  const i = spec.player.skills.findIndex((p) => p.fn === 'Independent')
  spec.player.skills[i] = generateSkill(4, {
    name: 'Bell Wisp',
    points: 100,
    required: ['function.independent', 'independent.anchored', { id: 'independent.autonomous-n', n: 1 }],
  })
  spec.player.independent[0].flaws = [
    generateSkill(1, { name: 'Urge', purpose: 'Flaw', points: 100, required: ['bane.compel-x'] }),
  ]
  const c = play(combat(spec), 7)
  const [owner, child] = c.state.field
  assert.deepEqual(windowFor(c.state).compel, { id: child.id, payers: [child.id, owner.id] })
  assert.throws(() => stepCombat(c, { type: 'end' }), /Compel/)
  assert.throws(() => stepCombat(c, { type: 'compel', id: child.id, payer: 'enemy' }))
  for (const payer of [owner, child]) {
    const after = stepCombat(c, { type: 'compel', id: child.id, payer: payer.id })
    assert.equal(windowFor(after.state).compel, undefined)
    assert.equal(after.state.field[0].ap, owner.ap - Number(payer === owner))
    assert.equal(after.state.field[1].ap, child.ap - Number(payer === child))
    assert.ok(after.state.field[1].complied)
  }
})
