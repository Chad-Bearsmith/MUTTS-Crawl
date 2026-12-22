// Crawl owner, Build Review 11. Enemy budgets are the approved R01 packages.
import { drawGroup, groupOptions } from '../scripts/review11-formations.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateBuild } from '../src/rules/build.ts'
import { budget, enemyPackages } from '../src/rules/creation.ts'
import { compile } from '../src/rules/construction.ts'
import { powerValue, powerBand, encounterKind, opponentTier } from '../src/encounters/scaling.ts'
import { expedition } from '../src/encounters/generate.ts'
import { encode, restore, advance, slot } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { area, challenge } from '../src/world/travel.ts'
import { repopulate } from '../src/world/region.ts'
import { discover, here, progress, gate } from '../src/dungeon/explore.ts'
import { center, dungeonGrid, paths, reachable } from '../src/exploration/navigation.ts'
import { approach, visit, use } from '../scripts/play-route.ts'
import { opponent } from '../src/dungeon/expedition.ts'
import { pick } from '../scripts/policy.ts'

test('Review 11 · five purchased BP values, a single Universal candidate and no FP or consumables', () => {
  const b = generateBuild(2, 0)
  assert.equal(powerValue(b), 100)
  const first = b.skills[0]
  b.skills.push(
    { ...first, purpose: 'Flaw', fn: 'Flaw', points: 600 },
    { ...first, purpose: 'Reward', points: 500, bindings: [{ id: 'reward.uses', n: 2 }] }
  )
  assert.equal(powerValue(b), 100)
  b.skills.push({
    ...first,
    purpose: 'Reward',
    points: 150,
    bindings: [{ id: 'restriction.charges', n: 2 }, { id: 'reward-restriction.no-improvement' }],
  })
  assert.equal(powerValue(b), 110)
  b.universal[0].points += 50
  b.skills.find((p) => p.fn === 'Passive')!.points += 24
  assert.equal(powerValue(b), 124.8)
  assert.equal(powerBand(b), 100)
  b.universal[1].points++
  assert.equal(powerBand(b), 125)
  b.skills.push({ ...first, points: 10 })
  assert.equal(powerValue(b), 125)
  let partner = b
  for (let i = 0; i < 200 && !partner.independent.length; i++) partner = generateBuild(i, 0)
  assert(partner.independent.length)
  partner.independent[0].skills[0].points = 500
  assert.equal(powerValue(partner, true), 100)
  assert.equal(powerValue(partner), 180)
  partner.skills.find((q) => q.fn === 'Independent')!.points += 50
  assert.equal(powerValue(partner, true), 110)
  assert.equal(powerValue(partner), 190)
})

test('Review 11 · every solo package is generated at its limit, never a step early', () => {
  const b = generateBuild(37, 0)
  for (const limit of [100, 125, 150, 175, 200, 225, 250, 275, 300]) {
    for (const p of b.skills) p.points = limit
    assert.equal(powerBand(b), limit)
    const found = new Set<string>()
    for (let i = 0; i < 160; i++) {
      const tier = opponentTier(i, limit)
      found.add(tier)
      assert(budget(tier).limit <= limit)
      assert(budget(opponentTier(i, limit, 'guard')).limit <= Math.max(100, limit - 25))
    }
    for (const t of enemyPackages.filter((t) => budget(t).limit === limit)) {
      assert(found.has(t))
      const x = expedition({ seed: 37, choice: 0, tier: t, kind: encounterKind(t) }, b)
      assert.deepEqual(x.tiers, [t])
      assert.equal(x.enemies.length, 1)
      assert.equal(x.enemies[0].build.skills[0].points, limit)
    }
  }
})

test('Review 11 · mandatory fights protect accessible stairs and objectives on the native grid', () => {
  const counts = new Set<number>(),
    goals = new Set<string>()
  for (let i = 0; i < 96; i++) {
    const cap = [100, 125, 150, 175, 200, 300][i % 6]
    const d = discover(47511 + i, 0, !!(i % 2), cap)
    const guards = d.maps.flatMap((m) => m.spawns.filter((e) => e.guardian))
    counts.add(guards.length)
    goals.add(d.goal)
    assert(guards.length >= 1 && guards.length <= Math.min(d.depth, cap === 100 ? 1 : cap < 175 ? 2 : 3))
    assert(d.maps.at(-1)!.spawns.at(-1)!.guardian)
    for (d.level = 0; d.level < d.depth; d.level++) {
      const m = here(d),
        f = progress(d)
      d.pos = m.start + 80
      d.foot = center(d.pos)
      const grid = dungeonGrid(d)
      const { prev } = paths(grid, d.foot)
      for (const o of grid.marks) {
        if (
          ['key', 'valve', 'up', 'down', 'exit', 'relic', 'seal', 'bell'].includes(o.kind) ||
          (o.kind === 'enemy' && m.spawns[o.i].guardian)
        )
          assert(reachable(prev, o), [i, d.level, o.kind].join('/'))
      }
      for (const e of m.spawns) assert(budget(e.tier!).limit <= cap)
      f.key = f.drained = true
      const idx = m.spawns.findIndex((e) => e.guardian)
      if (idx >= 0) {
        assert.equal(m.spawns[idx].mood, 'Stationary')
        if (guards.length === 3 && d.level < 2)
          assert.equal(budget(m.spawns[idx].tier!).limit, cap - (3 - d.level) * 25)
        assert.match(gate(d), /guardian/)
        f.positions[idx] = 0
      }
      assert.equal(gate(d), '')
    }
  }
  assert.deepEqual([...counts].sort(), [1, 2, 3])
  assert.equal(goals.size, 3)
})
test('Review 11 · pending encounters survive replay and cannot complete a Dungeon by walking past', () => {
  assert.equal(slot, 'journey-v17')
  for (const i of [2, 3, 12, 13]) {
    let j = journey(i, 0)
    j.world.completions = 4
    j = visit(j, i)
    assert(j.dungeon!.maps.every((m) => m.spawns.every((e) => e.tier === 'Basic Foe')))
  }
  let won = 0
  for (let seed = 0; seed < 6; seed++) {
    let j = visit(journey(seed, 0), 2)
    while (j.dungeon!.level < j.dungeon!.depth - 1) j = use(use(j, 2), 1)
    j = use(use(j, 2), 3)
    assert.throws(() => use(j, 1), /guardian/)
    const d = j.dungeon!,
      i = here(d).spawns.findIndex((e) => e.guardian)
    const before = opponent(j, i)
    j = advance(approach(j, i, true), { type: 'engage', index: i })
    assert.deepEqual(j.battle!.tiers, before.tiers)
    assert.equal(encode(restore(encode(j))), encode(j))
    assert(!encode(j).includes('powerValue'))
    assert.throws(() => restore(encode(j).replace(slot, 'journey-v14')))
    const retreat = advance(j, { type: 'flee' })
    assert(!retreat.dungeon && !retreat.training && retreat.world.completions === 0)
    while (j.battle!.next.options.length)
      j = advance(j, { type: 'pick', index: j.battle!.next.options.indexOf(pick(j.battle!)) })
    j = advance(j, { type: 'finish' })
    if (!j.dungeon) continue
    if (j.offer) j = advance(j, { type: 'reward', accept: false })
    j = use(j, 1)
    assert.equal(j.world.completions, 1)
    assert(!j.training)
    j = use(j, 1)
    assert(j.training)
    assert.deepEqual(restore(encode(j)), j)
    won++
  }
  assert(won > 0)
})
test('Review 11 · only cleared sites get new opponents and a later purchase cannot reroll them', () => {
  const j = journey(41, 0)
  const world = area(j)
  const ids = world.sites.flatMap((s, i) => (s.type === 'enemy' ? [i] : []))
  for (const i of ids) assert.equal(challenge(j, i).tiers.enemy0, 'Basic Foe')
  const [one, other] = ids
  const previous = challenge(j, other).contract
  for (const p of j.party.build.skills) p.points = 200
  j.world = repopulate({ ...j.world, completions: 4, cleared: [one] }, j.seed, j.party.build)
  const after = challenge(j, one).contract
  assert(budget(after.tier!).limit >= 150)
  assert.deepEqual(challenge(j, other).contract, previous)
  for (const p of j.party.build.skills) p.points = 100
  j.world = repopulate({ ...j.world, cleared: [other] }, j.seed, j.party.build)
  assert.deepEqual(challenge(j, one).contract, after)
  assert.equal(challenge(j, other).tiers.enemy0, 'Basic Foe')
  assert.equal(area(journey(41, 0)).sites[one].name, 'Skirmish')
})
test('Review 11 · seed 2, Second Skin must not raise its own activation threshold', () => {
  const base = [{ id: 'function.passive' }, { id: 'restriction.over-n-10-wounded', n: 3 }]
  for (const binding of [
    { id: 'boon.boost-x-function', x: 'Universal' },
    { id: 'boon.boost-x-universal-or-category', x: 'Health' },
    { id: 'boon.boost' },
  ])
    assert.throws(() => compile('Second Skin', 200, [...base, binding]), /own Wounded threshold/)
  assert.doesNotThrow(() =>
    compile('Second Skin', 200, [...base, { id: 'boon.boost-x-universal-or-category', x: 'Stamina' }])
  )
})

test('Review 11 · offline groups require their own thresholds and never exceed four', () => {
  const b = generateBuild(13, 0)
  assert.equal(drawGroup(b, 1), undefined)
  for (const [bp, count] of [
    [124, 0],
    [125, 1],
    [139, 1],
    [140, 3],
    [149, 3],
    [150, 5],
    [300, 5],
  ]) {
    for (const p of b.skills) p.points = bp
    const options = groupOptions(b)
    assert.equal(options.length, count)
    const found = new Set<string>()
    for (let i = 0; i < 100; i++) {
      const group = drawGroup(b, i)
      if (!group) continue
      assert.deepEqual(drawGroup(b, i), group)
      assert(group.length <= 4)
      found.add(group.map((t) => (t === 'Basic Foe' ? 'f' : 'e')).join(''))
    }
    assert.deepEqual(found, new Set(options))
  }
})

test('Reviews 07 and 11 · draining the floor removes Mist without rerolling the Steam Crab', () => {
  const before = visit(journey(1, 0), 2)
  const after = use(before, 3)
  const enemy = (j: typeof before) => {
    const battle = opponent(j, 1)
    return battle.combat.state.field.find((u) => u.id === 'enemy0')!.catalog.map((i) => i.purchase)
  }
  const initial = enemy(before)
  assert(initial.some((p) => p.name === 'Scalding Vent'))
  assert(opponent(before, 1).belfry?.mist)
  assert.equal(opponent(after, 1).belfry?.mist, undefined)
  assert.deepEqual(enemy(after), initial)
  assert.deepEqual(enemy(restore(encode(after))), initial)
  assert(!encode(after).includes('Scalding Vent'))
})
