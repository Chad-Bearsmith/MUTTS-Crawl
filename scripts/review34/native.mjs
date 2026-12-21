import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { discover, progress, tick, here } from '../../src/dungeon/explore.ts'
import { derive, stride, directions } from '../../src/dungeon/layout.ts'
import { center, pass, paths, dungeonGrid, reachable } from '../../src/exploration/navigation.ts'
const dir = '.artifacts/review34/'
const records = JSON.parse(readFileSync(dir + 'maps.json'))
let links = 0,
  changes = 0,
  targets = 0,
  ticks = 0
for (const row of records) {
  const remove = row.level === row.depth - 1 && row.goal !== 'relic'
  if (!remove && !row.loop.bridge) continue
  const seed = derive(row.world, 'entrance/' + row.entrance)
  const d = discover(seed, row.cycle, !row.kiln && derive(seed, 'moon/' + row.cycle) % 4 === 0)
  d.level = row.level
  const m = here(d),
    f = progress(d)
  assert.equal(m.seed, row.seed)
  assert.equal(d.goal, row.goal)
  if (remove) {
    m.sites.splice(2, 1)
    changes++
  }
  if (row.loop.bridge) {
    const [a, b] = row.loop.bridge
    assert(![a, b].includes(row.vault))
    const dx = b - a === 1 ? 1 : stride,
      dy = dx === 1 ? stride : 1
    const length = dx === 1 ? 18 : 14
    assert(!m.bridges.has(m.rooms[a].center + (length >> 1) * dx))
    for (let i = 0; i <= length; i++)
      for (let j = -1; j <= 1; j++) {
        const p = m.rooms[a].center + i * dx + j * dy
        m.ground.add(p)
        if (Math.abs(i - length / 2) <= 1) {
          m.bridges.add(p)
          if (dx === stride) m.vertical.add(p)
        }
      }
    links++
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
writeFileSync(dir + 'native.json', JSON.stringify(results))
console.log(results)
