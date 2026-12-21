import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { discover, progress, tick, here } from '../../src/dungeon/explore.ts'
import { derive, stride, directions } from '../../src/dungeon/layout.ts'
import { center, pass, paths, dungeonGrid, reachable } from '../../src/exploration/navigation.ts'
const dir = '.artifacts/review34/'
// Use the independent, pre-release room study as the expected route set.
const records = JSON.parse(readFileSync(dir + 'maps.json'))
let links = 0,
  changes = 0,
  targets = 0,
  ticks = 0
for (const row of records) {
  const remove = row.level === row.depth - 1 && row.goal !== 'relic'

  const seed = derive(row.world, 'entrance/' + row.entrance)
  const d = discover(
    seed,
    row.cycle,
    !row.kiln && derive(seed, 'moon/' + row.cycle) % 4 === 0,
    100,
    row.kiln ? 'kiln' : 'belfry'
  )
  d.level = row.level
  const m = here(d),
    f = progress(d)
  assert.equal(m.seed, row.seed)
  assert.equal(d.goal, row.goal)

  assert.deepEqual(
    m.sites.map((o) => o.kind),
    row.sites.map((s) => s[0]).filter((k) => !(remove && k === 'key'))
  )
  if (remove) changes++
  const edges = [...row.edges]
  if (row.loop.bridge) {
    edges.push([...row.loop.bridge, 0])
    links++
  }
  assert.equal(m.bridges.size, edges.length * 9)
  for (const [a, b, wet] of edges) {
    const p = (m.rooms[a].center + m.rooms[b].center) / 2
    assert(m.bridges.has(p))
    assert.equal(+m.flood.has(p), wet)
  }
  d.pos = m.start + directions[2]
  d.foot = center(d.pos)
  for (let i = 0; i < row.seed % 17; i++) {
    tick(d)
    ticks++
  }
  const vault = m.rooms[row.vault].center
  for (const open of [false, true]) {
    f.drained = open
    const grid = dungeonGrid(d)
    assert(pass(grid, d.foot))
    const { prev } = paths(grid, d.foot)
    assert(prev[center(m.end + stride)])
    for (const o of grid.marks) {
      const behind = o.kind === 'enemy' ? m.spawns[o.i].home === vault : m.sites[o.i].pos === vault
      assert.equal(reachable(prev, o), open || !behind)
      targets++
    }
  }
}
const results = { links, changes, targets, ticks }
assert.deepEqual(results, { links: 138, changes: 1346, targets: 86648, ticks: 32732 })
console.log(results)
