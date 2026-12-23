import { enterDungeon } from '../scripts/belfry.ts'
import { pick } from '../scripts/policy.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, encode, restore, type Journey, type Act } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import {
  discover,
  here,
  progress,
  gate,
  room,
  walkable,
  occupant,
  tick,
} from '../src/dungeon/explore.ts'
import { directions, path, moods } from '../src/dungeon/layout.ts'
import { finished } from '../src/rules/combat.ts'
import { opponent } from '../src/dungeon/expedition.ts'

test('Belfry · each wheel opens an otherwise unreachable treasure room and preserves the return route', () => {
  const found = new Set<string>()
  for (let i = 0; i < 256; i++) {
    const d = discover(i, i % 3, i % 7 === 0)
    found.add(d.goal)
    assert.ok(d.depth >= 1 && d.depth <= 3)
    for (let level = 0; level < d.depth; level++) {
      d.level = level
      const m = here(d),
        f = progress(d)
      d.pos = m.start + 80
      assert.equal(m.flood.size, 9)
      for (const t of m.sites)
        if (t.kind === 'secret' || t.kind === 'chest') assert.notEqual(room(d, t.pos)?.center, m.start)
      assert.equal(new Set(m.rooms.map((r) => r.name)).size, m.rooms.length)
      const reachable = new Set([d.pos])
      for (const p of reachable)
        for (const dir of directions) {
          const q = p + dir
          if (walkable(d, q) && occupant(d, q) < 0) reachable.add(q)
        }
      const vault = m.sites.find((t) => t.kind === 'chest')!.pos
      assert.ok(!reachable.has(vault))
      for (const p of [...m.rooms.map((r) => r.center), ...m.sites.map((t) => t.pos), m.end + 80])
        assert.equal(reachable.has(p), p !== vault, 'Seed ' + i + ' tile ' + p)
      for (const p of m.flood) assert.ok(!reachable.has(p))
      for (const e of m.spawns) found.add(e.mood)
      for (let count = 0; count < 10; count++) tick(d)
      assert.equal(new Set(f.positions).size, m.spawns.length)
      for (const p of f.positions)
        assert.ok(walkable(d, p) && !m.sites.some((t) => t.pos === p) && d.pos !== p)
      f.drained = true
      for (const p of m.flood) assert.ok(walkable(d, p))
      assert.ok(path(d.pos, vault, (p) => walkable(d, p) && occupant(d, p) < 0).length)
    }
  }
  assert.deepEqual(found, new Set([...moods, 'seal', 'relic', 'bell']))
})

test('Belfry · seed determines Guardian and Moonlit visits from the first Journey', () => {
  const guarded = enterDungeon(journey(0, 0))
  assert.equal(guarded.dungeon!.goal, 'seal')
  assert.ok(guarded.dungeon!.maps.at(-1)!.spawns.some((e) => e.guardian && e.tier === 'Basic Foe'))
  assert.deepEqual(restore(encode(guarded)), guarded)
  const moonlit = enterDungeon(journey(3, 0))
  assert.ok(moonlit.dungeon!.moon)
  assert.deepEqual(restore(encode(moonlit)), moonlit)
  for (const key of ['kiln', 'moon', 'boss']) {
    const saved = JSON.parse(encode(moonlit))
    saved.history.at(-1)[key] = true
    assert.throws(() => restore(JSON.stringify(saved)), /Invalid dungeon options/)
  }
})

function play(seed: number) {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  let j = journey(seed, 0, undefined, true)
  function send(a: Act) {
    j = advance(j, a)
  }
  function enter() {
    j = enterDungeon(j)
  }
  enter()
  function approach(p: number) {
    const d = j.dungeon!
    const steps = path(d.pos, p, (q) => walkable(d, q) && (q === p || occupant(d, q) < 0))
    assert.ok(steps.length || d.pos === p)
    for (const q of steps.slice(0, -1))
      send({ type: 'walk', dir: directions.indexOf(q - j.dungeon!.pos) })
  }
  function use(index: number, buy?: number) {
    approach(here(j.dungeon!).sites[index].pos)
    send(buy === undefined ? { type: 'useSite', index } : { type: 'useSite', index, buy })
  }
  function replay() {
    assert.deepEqual(restore(encode(j)), j)
  }
  function fight(i: number, lose = false) {
    approach(progress(j.dungeon!).positions[i])
    send({ type: 'engage', index: i })
    assert.equal(Object.keys(j.battle!.tiers).length, 1)
    replay()
    while (!finished(j.battle!.combat) && j.battle!.combat.stage !== 'defeat') {
      const {
        combat: c,
        next: { options: os },
        picks,
      } = j.battle!
      assert.deepEqual(c.objectives, [])
      const o = lose
        ? (os.find((o) => o.cmd.type === 'pass') ?? os.find((o) => o.cmd.type === 'end') ?? os[0])
        : pick(j.battle!)
      assert.ok(picks.length < 120)
      send({ type: 'pick', index: os.indexOf(o) })
    }
  }
  return {
    enter,
    send,
    use,
    replay,
    approach,
    fight,
    get j() {
      return j
    },
    get d() {
      return j.dungeon!
    },
    get f() {
      return progress(j.dungeon!)
    },
  }
}

test('Belfry · a three-floor Journey, gated descent, backtracking, lift and fresh visit', () => {
  const r = play(4)
  assert.equal(r.d.depth, 3)
  assert.throws(() => r.send({ type: 'explore' }))
  assert.throws(() => r.send({ type: 'townRest' }))
  assert.throws(() => r.send({ type: 'useSite', index: 2 }))
  assert.throws(() => r.send({ type: 'engage', index: 0 }))
  assert.throws(() => r.use(1), /brass key/)
  r.send({ type: 'beginCamp' })
  r.send({ type: 'endCamp' })
  r.use(2)
  r.use(1)
  assert.equal(r.d.scenes, 1)
  r.use(3)
  r.use(0)
  assert.equal(r.d.scenes, 1)
  assert.ok(r.f.unlocked)
  r.use(1)
  assert.ok(r.f.drained)
  r.use(2)
  r.use(1)
  r.use(2)
  assert.match(gate(r.d), /Drain/)
  r.use(3)
  assert.match(gate(r.d), /guardian/)
  r.fight(here(r.d).spawns.findIndex((e) => e.guardian))
  r.send({ type: 'finish' })
  if (r.j.offer) r.send({ type: 'reward', accept: false })
  r.use(1)
  assert.ok(r.d.complete)
  assert.equal(r.j.earnings, 0)
  r.replay()
  r.use(1)
  assert.equal(r.j.place, 'town')
  assert.equal(r.j.earnings, 0)
  assert.equal(r.j.party.wealth, 140)
  assert.equal(r.j.dungeon, undefined)
  assert.ok(r.j.training)
  r.replay()
  assert.throws(() => r.enter())
  r.send({ type: 'training', train: [] })
  assert.throws(() => r.send({ type: 'training', train: [] }))
  r.enter()
  assert.ok(!r.d.complete && r.d.cycle === 1)
  r.replay()
})
test('Belfry · replay walking, secrets, loot and a relic without a Boss', () => {
  const r = play(20)
  const before = encode(r.j)
  const initial = r.d.pos
  r.approach(here(r.d).sites[3].pos)
  r.send({ type: 'wait', count: 33 })
  assert.equal(restore(before).dungeon!.pos, initial)
  r.replay()
  assert.ok(opponent(r.j, 0).belfry?.mist)
  r.use(3)
  assert.ok(!opponent(r.j, 0).belfry?.mist)
  r.use(7)
  assert.equal(r.j.party.build.skills.length, 7)
  assert.throws(() => r.use(7))
  r.use(6)
  r.use(2)
  assert.throws(() => r.use(1), /guardian/)
  r.fight(here(r.d).spawns.findIndex((e) => e.guardian))
  r.send({ type: 'finish' })
  if (r.j.offer) r.send({ type: 'reward', accept: false })
  r.use(1)
  r.use(1)
  assert.equal(r.j.place, 'town')
  r.send({ type: 'training', train: [] })
  while (r.j.party.marks.length) {
    r.send({ type: 'improve', skill: r.j.party.marks[0] })
    r.send({ type: 'upgrade' })
  }
  r.enter()
  assert.ok(!r.d.complete && !r.f.drained && !r.f.taken.length)
  r.replay()
})
test('Belfry · a victory clears only the engaged Enemy and the trader spends secured Wealth only', () => {
  const r = play(1)
  r.use(3) // This opponent now guards the flooded treasure room.
  r.fight(2)
  assert.equal(r.j.battle!.combat.stage, 'won')
  r.send({ type: 'finish' })
  assert.deepEqual(r.f.cleared, [2])
  assert.throws(() => r.send({ type: 'engage', index: 2 }))
  assert.equal(r.j.earnings, 10)
  r.use(7, 1)
  assert.equal(r.j.earnings, 10)
  assert.equal(r.j.party.wealth, 60)
  assert.throws(() => r.use(7, 1))
  r.use(0)
  assert.equal(r.j.party.wealth, 50)
  assert.equal(r.j.earnings, 0)
  r.enter()
  assert.ok(r.f.positions.every(Boolean))
  assert.deepEqual(r.f.sold, [])
  r.replay()
})
test('Belfry · Consequence forfeits the balance, keeps earned Skills and resets the dungeon', () => {
  const r = play(20)
  r.use(7)
  r.use(2)
  r.fight(here(r.d).spawns.findIndex((e) => e.guardian))
  r.send({ type: 'finish' })
  if (r.j.offer) r.send({ type: 'reward', accept: false })
  r.use(1)
  const wallet = r.j.party.wealth - r.j.earnings
  r.fight(0, true)
  assert.equal(r.j.battle!.combat.stage, 'defeat')
  r.replay()
  r.send({ type: 'pick', index: 1 })
  r.send({ type: 'finish' })
  assert.equal(r.j.place, 'town')
  assert.equal(r.j.party.wealth, wallet)
  assert.equal(r.j.earnings, 0)
  assert.equal(r.j.party.build.skills.length, 8)
  assert.ok(!r.j.dungeon && !r.j.training)
  assert.throws(() => r.enter())
  r.replay()
})
