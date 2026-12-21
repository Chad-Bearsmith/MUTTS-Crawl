// Run outside the playable build. Build real visits with the current generator.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { journey } from '../../src/journey/journey.ts'
import { area } from '../../src/world/travel.ts'
import { visit } from '../../src/dungeon/expedition.ts'
import { here, gate, progress } from '../../src/dungeon/explore.ts'
import { X, Y, distance, directions } from '../../src/dungeon/layout.ts'
import { center, dungeonGrid, paths, reachable, pass } from '../../src/exploration/navigation.ts'
import { sources, themes } from '../../src/encounters/zones.ts'
import { fixture } from '../review27/fixtures.mjs'

const dir = '.artifacts/review34/'
mkdirSync(dir, { recursive: true })
const worlds = Number(process.argv[2] || 64)
const rows = []
let verified = 0,
  targets = 0,
  guardians = 0,
  repeated = 0,
  drained = 0,
  skipped = 0,
  regenerations = 0
const roomAt = (m, p) =>
  m.rooms.reduce((best, r) => (distance(p, r.center) < distance(p, best.center) ? r : best)).id
function graph(m) {
  const edges = []
  for (const a of m.rooms)
    for (const b of m.rooms) {
      if (b.id <= a.id || distance(a.center, b.center) > 18) continue
      const mid = (a.center + b.center) / 2
      if (m.bridges.has(mid)) edges.push([a.id, b.id, +m.flood.has(mid)])
    }
  assert.equal(m.bridges.size, edges.length * 9)
  assert.equal(edges.filter((e) => e[2]).length, 1)
  return edges
}
// Exhaust the connected component on the 8px grid, with all bodies present.
// An undirected path out is also a legal return. Check the stair landing too.
function native(d) {
  const m = here(d),
    f = progress(d)
  const spawn = center(m.start + directions[2]),
    back = center(m.end + directions[2])
  for (const open of [false, true]) {
    f.drained = open
    const g = dungeonGrid(d),
      { prev } = paths(g, spawn)
    assert(pass(g, back) && prev[back])
    for (const o of g.marks) {
      const dry = o.kind === 'enemy' ? m.spawns[o.i].home !== m.sites[4].pos : o.i !== 4
      assert.equal(reachable(prev, o), open || dry, JSON.stringify([d.cycle, m.seed, o]))
      targets++
    }
  }
  f.drained = false
  verified++
}
function inspect(d, meta, checkGrid) {
  const definitions = new Map()
  assert(themes[d.family.place][d.family.theme])
  let required = 0,
    groups = 0
  for (const [level, m] of d.maps.entries()) {
    d.level = level
    const f = progress(d)
    const edges = graph(m)
    const at = (p) => roomAt(m, p)
    const sites = m.sites.map((t) => [t.kind, at(t.pos)])
    const start = at(m.start),
      end = at(m.end),
      vault = sites[4][1]
    assert.equal(edges.filter((e) => e.slice(0, 2).includes(vault)).length, 1)
    assert.equal(sites[2][0], 'key')
    assert.equal(sites[3][0], 'valve')
    assert.equal(sites[4][0], 'chest')
    const guards = m.spawns.filter((s) => s.guardian)
    assert(guards.length <= 1)
    if (guards.length) {
      required++
      assert(guards[0].home === m.end && !guards[0].group)
    }
    if (level === d.depth - 1) assert(guards.length === 1)
    const foes = m.spawns.map((s, i) => {
      const p = s.terrain
      const src = p.id === 'clear' ? undefined : sources[p.id]
      if (src) {
        assert(d.family.pool.includes(p.id))
        const key = [p.hazardName, p.effects]
        if (definitions.has(p.id)) {
          assert.deepEqual(key, definitions.get(p.id))
          repeated++
        }
        definitions.set(p.id, key)
        if (src.wet) {
          assert.notEqual(at(s.home), vault)
          drained++
        }
      }
      assert.equal(f.positions[i], s.pos)
      if (s.group) groups++
      return [
        at(s.home),
        s.guardian ? 1 : 0,
        s.group?.length || 1,
        src ? p.hazardName || src.name : '',
        +!!src?.wet,
        s.mood,
      ]
    })
    if (checkGrid) native(d)
    assert.match(gate(d), /key/)
    f.key = true
    if (level === d.depth - 1 && d.goal === 'bell') {
      assert.match(gate(d), /wheel/)
      f.drained = true
    }
    if (guards.length) {
      assert.match(gate(d), /guardian/)
      const i = m.spawns.findIndex((s) => s.guardian)
      f.positions[i] = 0
      guardians++
    } else skipped++
    assert.equal(gate(d), '')
    rows.push({
      ...meta,
      level,
      seed: m.seed,
      kiln: !!d.kiln,
      theme: d.family.theme,
      depth: d.depth,
      goal: d.goal,
      rooms: m.rooms.length,
      cols: m.rooms.filter((r) => Y(r.center) === 8).length,
      start,
      end,
      vault,
      edges,
      sites,
      foes,
      guard: guards.length,
    })
  }
  assert(required >= 1 && required <= Math.min(d.depth, meta.bp >= 175 ? 3 : meta.bp >= 125 ? 2 : 1))
  assert(groups <= 1)
}
for (let world = 0; world < worlds; world++) {
  const base = journey(world, world % 3),
    sites = area(base).sites
  const bp = 125 + (world % 8) * 25
  const high = fixture(world % 64, bp)
  const points = [100, bp]
  for (let entrance = 16; entrance < 32; entrance++) {
    const s = sites[entrance]
    assert.equal(s.type, 'dungeon')
    const previous = []
    for (const cycle of [0, 1]) {
      const plans = []
      for (const budget of points) {
        const j = {
          ...base,
          party: { ...base.party, build: budget === 100 ? base.party.build : high },
          place: 'world',
          visits: cycle,
        }
        visit(j, { type: 'enter', kiln: s.kiln, entrance })
        const d = j.dungeon
        const key = [d.goal, ...d.maps.map((m) => m.seed)]
        if (cycle === 1) {
          assert.notDeepEqual(key, previous[plans.length])
          regenerations++
        } else previous.push(key)
        plans.push(key)
        inspect(
          d,
          { world, entrance, cycle, bp: budget },
          (world + entrance + cycle * 3 + (budget === 100 ? 0 : 4)) % 8 === 0
        )
      }
      assert.deepEqual(plans[0], plans[1])
    }
  }
  if (world % 8 === 7) console.log('worlds', world + 1, rows.length)
}
const stats = {
  worlds,
  floors: rows.length,
  verified,
  targets,
  guardians,
  repeated,
  drained,
  skipped,
  regenerations,
}
console.log(stats)
writeFileSync(dir + 'floors.json', JSON.stringify({ stats, rows }))
