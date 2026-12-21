import { clearGuard } from '../scripts/belfry.ts'
import { test } from 'node:test'
import { render } from '../src/exploration/landscape.js'
import assert from 'node:assert/strict'
import { advance, encode, restore, type Journey } from '../src/journey/journey.ts'
import { valleyJourney as journey } from '../scripts/valley-fixture.ts'
import { approach, visit, use } from '../scripts/play-route.ts'
import { worldGrid, terrain } from '../src/exploration/valley.ts'
import { area, challenge } from '../src/world/travel.ts'
import { here, progress } from '../src/dungeon/explore.ts'
import {
  dungeonGrid,
  pass,
  px,
  py,
  center,
  node,
  step,
  paths,
  reachable,
} from '../src/exploration/navigation.ts'
import { pick } from '../scripts/policy.ts'
import { finished } from '../src/rules/combat.ts'
import { valley, home } from '../src/world/region.ts'

function replay(j: Journey) {
  const next = restore(encode(j))
  assert.deepEqual(next, j)
  return next
}
test('Native travel checks every step in a repeated command, even on replay', () => {
  let j = advance(journey(20, 1), { type: 'explore', native: true })
  const g = worldGrid(area(j), j.world)
  const n = j.world.foot!
  const dir = step.findIndex((d) => pass(g, n + d) && !pass(g, n + 6 * d))
  assert.notEqual(dir, -1)
  assert.throws(() => advance(j, { type: 'stride', dir, count: 6 }), /blocked/)
  const a = advance(j, { type: 'stride', dir })
  assert.equal(Math.abs(px(a.world.foot!) - px(n)) + Math.abs(py(a.world.foot!) - py(n)), 8)
  assert.equal(j.world.foot, n)
  const edit = JSON.parse(encode(a))
  edit.history.at(-1).count = 6
  assert.throws(() => restore(JSON.stringify(edit)), /blocked/)
  j = approach(a, 4)
  const log = j.history
  j = advance(j, { type: 'interact', index: 4 })
  assert.equal(j.history, log)
  assert.equal(
    replay(advance(j, { type: 'stride', dir: step.findIndex((d) => pass(g, j.world.foot! + d)) }))
      .visits,
    0
  )
})
test('Opening the wheel restores the only crossing. Solid used objects, position and state survive floor changes and reload', () => {
  let j = visit(journey(2, 0), 3)
  assert.throws(() => use(j, 4), /unreachable/)
  assert.throws(() => advance(j, { type: 'useSite', index: 4 }))
  j = use(j, 3)
  const d = j.dungeon!
  assert.ok(progress(d).drained)
  const chest = here(d).sites[4].pos
  j = replay(use(j, 4))
  assert.ok(!pass(dungeonGrid(j.dungeon!), center(chest)))
  assert.throws(() => use(j, 4))
  j = use(use(j, 2), 1)
  assert.equal(j.dungeon!.level, 1)
  j = use(j, 0)
  assert.equal(j.dungeon!.level, 0)
  assert.ok(progress(j.dungeon!).drained)
  assert.ok(progress(j.dungeon!).taken.includes(chest))
  j = replay(use(j, 0))
  assert.equal(j.world.completions, 0)
  assert.ok(!j.training)
  assert.notDeepEqual(visit(j, 3).dungeon!.maps, d.maps)
})
test('Surviving and cleared encounters persist separately. Refresh only once at completion, even before the lift', () => {
  // Recorded 0.8.11 purchases and decisions use the original Journey generator.
  let j = advance(journey(1, 0, undefined, true), { type: 'explore', native: true })
  const map = area(j),
    i = map.sites.findIndex((s) => s.name === 'Skirmish')
  const survivor = i === 8 ? 9 : 8,
    original = challenge(j, i).contract,
    remaining = challenge(j, survivor).contract
  const p = center(map.sites[i].pos)
  assert.ok(!pass(worldGrid(map, j.world), p))
  j = visit(j, i)
  while (!finished(j.battle!.combat)) {
    const b = j.battle!
    assert.ok(b.picks.length < 100)
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  j = advance(j, { type: 'finish' })
  if (j.offer) j = advance(j, { type: 'reward', accept: false })
  assert.ok(pass(worldGrid(area(j), j.world), p))
  assert.deepEqual(j.world.cleared, [i])
  j = replay(use(visit(j, 2), 0))
  assert.deepEqual(j.world.cleared, [i])
  j = visit(j, 3)
  while (!j.dungeon!.complete) j = use(clearGuard(use(j, 2)), 1)
  assert.equal(j.world.completions, 1)
  assert.equal(j.wins, 2)
  const refreshed = challenge(j, i).contract
  assert.notEqual(refreshed.seed, original.seed)
  assert.deepEqual(challenge(j, survivor).contract, remaining)
  assert.ok(!pass(worldGrid(area(j), j.world), p))
  assert.equal(j.training, undefined)
  j = replay(use(replay(j), 1))
  assert.ok(j.training)
  assert.equal(j.world.completions, 1)
  assert.deepEqual(challenge(j, i).contract, refreshed)
  assert.deepEqual(area(j).roads, map.roads)
  assert.deepEqual(
    area(j).sites.map((s) => s.pos),
    map.sites.map((s) => s.pos)
  )
})
test('Progression preserves existing entrances and allows access to later ones', () => {
  let j = journey(41, 0, undefined, true)
  for (const index of [2, 3, 2, 2]) {
    j = visit(j, index)
    while (!j.dungeon!.complete) {
      j = use(j, 2)
      if (j.dungeon!.goal === 'bell' && j.dungeon!.level === j.dungeon!.depth - 1) j = use(j, 3)
      j = use(clearGuard(j), 1)
    }
    j = advance(use(j, 1), { type: 'training', train: [] })
    while (j.party.marks.length) {
      j = advance(j, { type: 'improve', skill: j.party.marks[0] })
      if (j.party.pending) j = advance(j, { type: 'upgrade' })
      if (j.evolution) j = advance(j, { type: 'evolve', accept: false })
    }
    j = advance(j, { type: 'townRest' })
    if (j.world.completions === 2) {
      assert.equal(area(j).sites.length, 13)
      const east = replay(visit(j, 12))
      assert.ok(east.dungeon!.kiln)
      assert.equal(here(east.dungeon!).spawns[0].tier, 'Basic Foe')
    }
  }
  assert.equal(j.world.completions, 4)
  assert.equal(area(j).sites.length, 14)
  const original = valley(j.seed)
  assert.deepEqual(area(j).sites.slice(0, 12), original.sites)
  assert.ok([...original.roads].every((p) => area(j).roads.has(p)))
  j = replay(visit(j, 13))
  assert.ok(j.dungeon!.kiln)
  assert.equal(here(j.dungeon!).spawns[0].tier, 'Basic Foe')
})
test('All native approaches remain usable and bridges cross the visible river', () => {
  for (const i of [0, 3, 12, 87]) {
    const map = valley(i, 2),
      g = worldGrid(map, home())
    const m = terrain(map).m
    const { prev } = paths(g, center(map.sites[0].pos))
    assert.ok(g.marks.every((o) => reachable(prev, o)))
    for (const [x, y] of m.bridges) {
      for (let u = 0; u < 320; u += 8) assert.ok(prev[node(x + u, y)])
      assert.ok(!pass(g, node(x + 160, y + 64)))
    }
    for (const t of m.woodland) assert.ok(!pass(g, node(t.root, t.y - 10)))
  }
})

test('World-aligned chunk boundaries preserve complete pixel rows at every location and both bridges', () => {
  const { m } = terrain(valley(1))
  function sample(x: number, y: number, width: number, height: number) {
    const data = new Uint8ClampedArray(width * height * 4)
    render(m, x, y, width, height, { width, height, data, colorSpace: 'srgb' } as ImageData)
    return new Uint32Array(data.buffer)
  }
  for (const { x, y } of [...m.markers, ...m.bridges.map(([x, y]) => ({ x, y }))]) {
    const sm = sample(x - 105, y - 96, 212, 192),
      lg = sample(x - 161, y - 152, 324, 304)
    for (let row = 0; row < 192; row++) {
      const offset = (row + 56) * 324 + 56
      assert.deepEqual(sm.subarray(row * 212, row * 212 + 212), lg.subarray(offset, offset + 212))
    }
  }
})
