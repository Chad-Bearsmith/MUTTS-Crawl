import test from 'node:test'
import assert from 'node:assert/strict'
import { valleyGenerator, encode, restore, advance } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { importRun, exportRun, play } from '../src/encounters/run.ts'
import { visit } from '../scripts/play-route.ts'
import { priorGenerator } from '../src/rules/archetypes/variation.ts'
import { assembleStarter, draft, generateBuild, plans } from '../src/rules/starters.ts'
import { enemyPlan, enemyPlans, generateEnemy } from '../src/rules/enemy.ts'
import type { Build } from '../src/rules/build.ts'
import { members } from '../src/rules/combat.ts'
import { useSkill, prepare, finish } from '../src/rules/runtime.ts'
import { reactionWindow, triggers, type Event } from '../src/rules/events.ts'
import { matchups, rival, solo, starter } from '../src/encounters/situations.ts'

test('Review 22 · replay the previous 64-plan journey, its specialists and its battle picks', () => {
  const old = restore(
    JSON.stringify({
      version: 'journey-v17',
      generator: 'crawl-64-v1',
      seed: 0,
      choice: 0,
      identity: { name: 'Moss', model: 'Rowan' },
      history: [],
    })
  )
  const fresh = journey(0, 0, old.identity)
  assert.deepEqual(
    old.party.build.skills.map((p) => p.total ?? p.magnitude),
    [45, 70, 45, 70, 12, 10]
  )
  assert.deepEqual(
    old.world.rivals[11]!.skills.map((p) => p.total ?? p.magnitude),
    [40, 65, 12, 8, 19]
  )
  assert.notDeepEqual(fresh.party.build, old.party.build)
  assert.notDeepEqual(fresh.world.rivals[11], old.world.rivals[11])
  for (const j of [old, fresh]) {
    const field = visit(j, 8)
    const played = advance(field, { type: 'pick', index: 0 })
    assert.equal(played.battle!.contract.legacy, j.legacy)
    assert.equal(JSON.parse(encode(played)).generator, j === old ? priorGenerator : valleyGenerator)
    assert.deepEqual(restore(encode(played)), played)
    const dungeon = visit(j, 2)
    assert.deepEqual(restore(encode(dungeon)), dungeon)
  }
  const raw = JSON.stringify({
    version: 'encounters-v12',
    seed: 0,
    choice: 0,
    kind: 'Skirmish',
    picks: [],
  })
  const run = importRun(raw)
  assert.equal(exportRun(run), raw)
  assert.deepEqual(run.combat.player, old.party.build)
  const picked = play(run, 0)
  assert.deepEqual(importRun(exportRun(picked)), picked)
})

test('Review 22 · each player and standard Enemy plan has active alternatives on matching draws', () => {
  const players = new Set<string>(),
    foes = new Set<string>()
  function changed(before: Build, after: Build) {
    const purchases = (b: Build) => [...b.skills, ...b.independent.flatMap((c) => c.skills)]
    const a = purchases(before),
      b = purchases(after)
    assert.deepEqual(before.universal, after.universal)
    assert.deepEqual(
      a.map((p) => p.name),
      b.map((p) => p.name)
    )
    for (const [i, p] of a.entries()) {
      if (p.fn === 'Flaw' || (p.fn === 'Action' && p.labels.includes('Attack')))
        assert.deepEqual(b[i], p)
      if (p.fn === 'Passive') assert.equal(b[i].magnitude, p.magnitude)
      assert.equal(b[i].labels.includes('Innate'), p.labels.includes('Innate'))
    }
    return a.some(
      (p, i) => ['Action', 'Reaction'].includes(p.fn) && p.labels.join() !== b[i].labels.join()
    )
  }
  for (
    let seed = 0;
    seed < 4000 && (players.size < plans.length || foes.size < enemyPlans.length);
    seed++
  ) {
    for (const c of draft(seed)) {
      if (
        !players.has(c.plan) &&
        changed(assembleStarter(c, seed, true), assembleStarter(c, seed, false, false))
      )
        players.add(c.plan)
    }
    const name = enemyPlan(seed)
    if (
      !foes.has(name) &&
      changed(generateEnemy(seed, 'Basic Foe', undefined, priorGenerator), generateEnemy(seed))
    )
      foes.add(name)
  }
  assert.deepEqual(players, new Set(plans))
  assert.deepEqual(foes, new Set(enemyPlans))
})

test('Review 22 · situational responses stay tied to the right opponent and environment', () => {
  const changed = new Set<string>()
  for (const tier of ['Basic Foe', 'Basic Elite', 'Basic Boss'] as const) {
    for (const name of solo) {
      const player = starter(name, 10)
      for (const role of matchups(player, tier, 3).roles) {
        const key = tier + role
        for (let seed = 0; seed < 32 && !changed.has(key); seed++) {
          const old = rival(role, seed, tier, player, 3, true),
            current = rival(role, seed, tier, player, 3)
          assert.deepEqual(
            current.skills.filter((p) => p.fn === 'Flaw'),
            old.skills.filter((p) => p.fn === 'Flaw')
          )
          assert.deepEqual(
            current.independent.map((c) => c.flaws),
            old.independent.map((c) => c.flaws)
          )
          const active = (b: Build) =>
            b.skills
              .filter((p) => p.fn === 'Action' || p.fn === 'Reaction')
              .map((p) => p.labels.join())
              .join('/')
          if (active(old) !== active(current)) changed.add(key)
        }
      }
    }
  }
  assert.equal(changed.size, 10)
})

test('Review 22 · richer Grave Gardener recovery actually spends the extra Nectar', () => {
  const build = generateBuild(10, 1)
  assert(build.skills.some((p) => p.labels.includes('Nectar Boon') && p.labels.includes('On Acid')))
  const [u] = members('pc', build, true)
  u.ap = 2
  u.zone = 1
  u.damage = 55
  const cmd = { active: u.id, turn: 1, round: 1, targets: [u.id] }
  u.conditions.push({ kind: 'Boon', label: 'Z', x: 'Nectar', magnitude: 1 })
  assert.throws(() => prepare([u], u, 'Morning Dew', cmd), /Insufficient Boon Magnitude/)
  u.conditions.at(-1)!.magnitude++
  const use = useSkill([u], u, 'Morning Dew', cmd, 12)
  finish([u], use.frame!, { turn: 1 })
  assert.equal(u.ap, 1)
  assert(u.damage < 55)
  assert(!u.conditions.some((c) => c.x === 'Nectar' && c.magnitude))
  assert(u.conditions.some((c) => c.x === 'Stamina' && c.label === 'Fortune X' && c.magnitude))
})

test('Review 22 · Gambit can rescue its own missed strike without triggering on self-targets', () => {
  const b = generateEnemy(104)
  const tags = b.skills.find((p) => p.labels.includes('Support'))!.labels
  const event: Event = {
    kind: 'Action',
    tags: ['Attack'],
    effects: [],
    source: 'foe',
    targets: ['pc'],
    initial: -5,
  }
  assert(tags.includes('On Attack') && triggers('On Attack', event))
  assert(reactionWindow(event, tags, 'foe'))
  for (const change of [{ source: 'pc' }, { targets: ['foe', 'pc'] }, { initial: 1 }])
    assert(!reactionWindow({ ...event, ...change }, tags, 'foe'))
  const counter = b.skills.find((p) => p.labels.includes('If Targeted'))!
  assert(counter.labels.includes('Source Only') && counter.labels.includes('Attack'))
})
