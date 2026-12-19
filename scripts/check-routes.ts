import { valley, home } from '../src/world/region.ts'
import { worldGrid, departure, terrain } from '../src/exploration/valley.ts'
import { dungeonGrid, paths, center, reachable } from '../src/exploration/navigation.ts'
import { discover } from '../src/dungeon/explore.ts'
import { derive } from '../src/dungeon/layout.ts'
import assert from 'node:assert/strict'

const count = Number(process.argv[2] ?? 256)
let floors = 0,
  sites = 0
for (let i = 0; i < count; i++) {
  for (const arrivals of [0, 1, 2]) {
    const m = valley(i, arrivals),
      w = home(),
      g = worldGrid(m, w)
    const { markers } = terrain(m).m
    for (const a of markers)
      if (a.i >= 12)
        for (const b of markers)
          if (b.i < a.i) {
            assert.ok(
              Math.abs(a.x - b.x) > (a.art.w + b.art.w) / 2 + 4 ||
                a.y - a.art.h > b.y + 4 ||
                b.y - b.art.h > a.y + 4,
              'Entrance silhouette overlaps on ' + i + ' / ' + a.i + ' / ' + b.i
            )
          }
    const from = departure(m, w),
      { prev } = paths(g, from)
    assert.ok(prev[departure(m, { ...w, town: 1 })], 'Town ' + i)
    for (const o of g.marks) {
      assert.ok(reachable(prev, o), 'World ' + i + ' / ' + arrivals + ' / ' + o.i)
      sites++
    }
  }
  for (const theme of ['belfry', 'moon', 'kiln']) {
    const d = discover(theme === 'kiln' ? derive(i, 'kiln') : i, 0, theme === 'moon')
    for (d.level = 0; d.level < d.depth; d.level++) {
      const m = d.maps[d.level],
        f = d.floors[d.level]
      floors++
      for (const drained of [false, true]) {
        f.drained = drained
        const grid = dungeonGrid(d),
          { prev } = paths(grid, center(m.start + 80))
        assert.ok(prev[center(m.end + 80)])
        for (const o of grid.marks) {
          const vault = o.kind === 'enemy' ? m.spawns[o.i].home === m.sites[4].pos : o.i === 4
          assert.equal(
            reachable(prev, o),
            drained || !vault,
            theme + ' ' + i + ' / ' + d.level + ' / ' + o.kind + o.i
          )
          sites++
        }
      }
    }
  }
  if (i % 32 === 31) console.log(i + 1, 'seeds checked')
}
console.log({ worlds: count * 3, floors, sites })
