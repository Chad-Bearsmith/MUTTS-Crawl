import test from 'node:test'
import assert from 'node:assert/strict'
import { journey, restore, encode, currentGenerator, hazardGenerator } from '../src/journey/journey.ts'
import { visit, use } from '../scripts/play-route.ts'
import { gate, here, progress } from '../src/dungeon/explore.ts'
import { dungeonGrid, paths, reachable } from '../src/exploration/navigation.ts'

test('Objectives · Bell needs drainage, Relic needs a key, Seal needs neither. All need their guardian.', () => {
  for (const [world, entrance, goal] of [
    [32, 16, 'bell'],
    [27, 16, 'relic'],
    [7, 17, 'seal'],
  ] as const) {
    let j = visit(journey(world, 0), entrance)
    const d = j.dungeon!
    assert.equal(d.depth, 1)
    assert.equal(d.goal, goal)
    assert.equal(
      here(d).sites.some((s) => s.kind === 'key'),
      goal === 'relic'
    )
    if (goal !== 'seal') {
      assert.match(gate(d), goal === 'relic' ? /brass key/ : /wheel/)
      j = use(
        j,
        here(d).sites.findIndex((s) => s.kind === (goal === 'bell' ? 'valve' : 'key'))
      )
    }
    assert.match(gate(j.dungeon!), /guardian/)
    const raw = encode(j),
      copy = restore(raw)
    assert.equal(JSON.parse(raw).generator, currentGenerator)
    assert.equal(encode(copy), raw)
    const resumed = copy.dungeon!
    assert.match(gate(resumed), /guardian/)
    progress(resumed).positions[here(resumed).spawns.findIndex((e) => e.guardian)] = 0
    assert.equal(gate(resumed), '')
  }
})

test('Kiln · a dry gallery offers a return from the key without bypassing the flooded chest', () => {
  for (const generator of [currentGenerator, hazardGenerator] as const) {
    const j = visit(journey(6, 0, undefined, undefined, generator), 17)
    const d = j.dungeon!,
      m = here(d)
    assert.equal(m.sites[1].kind, 'down')
    assert.match(gate(d), /brass key/)
    const mid = (m.rooms[3].center + m.rooms[4].center) / 2
    assert.equal(m.bridges.has(mid), generator === currentGenerator)
    assert(!m.flood.has(mid))
    for (const drained of [false, true]) {
      progress(d).drained = drained
      const g = dungeonGrid(d),
        { prev } = paths(g, d.foot!)
      const vault = m.sites.findIndex((s) => s.kind === 'chest')
      assert.equal(
        reachable(
          prev,
          g.marks.find((o) => o.kind === 'chest' && o.i === vault)!
        ),
        drained
      )
    }
  }
})

test('v8 Bell · the old key and wheel replay at their original site indices', () => {
  const j = visit(journey(32, 0, undefined, undefined, hazardGenerator), 16)
  assert.match(gate(j.dungeon!), /brass key/)
  const keyed = use(j, 2)
  assert.match(gate(keyed.dungeon!), /wheel/)
  const raw = encode(use(keyed, 3)),
    copy = restore(raw)
  assert.equal(JSON.parse(raw).generator, hazardGenerator)
  assert.equal(encode(copy), raw)
  assert.match(gate(copy.dungeon!), /guardian/)
})
