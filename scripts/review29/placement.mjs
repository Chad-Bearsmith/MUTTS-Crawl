// Additional placement checks, including the district-boundary regression
// on seeds 54 and 79. The full movement study lives in measure.mjs.
import assert from 'node:assert/strict'
import { atlas } from '../../src/world/atlas.ts'
import { tx, ty } from '../../src/world/scale.ts'
import { terrain, worldGrid } from '../../src/exploration/valley.ts'
import { node, pass, step, inReach } from '../../src/exploration/navigation.ts'
const count = Number(process.argv[2] ?? 160)
const queue = new Int32Array(384 * 256 * 64)
let crossings = 0,
  visits = 0
for (let i = 0; i < count; i++) {
  const m = atlas(i, 16),
    districts = m.atlas.districts
  for (let id = 0; id < 8; id++) {
    const region = m.sites.filter((s) => districts[s.pos] === id)
    for (const [type, total] of [
      ['enemy', 12],
      ['vista', 4],
      ['town', 2],
      ['dungeon', 4],
    ])
      assert.equal(
        region.filter((s) => s.type === type).length,
        total,
        'seed ' + i + ' region ' + id + ' ' + type
      )
    for (const offset of [0, 8]) {
      const wave = m.sites.slice(160 + offset, 168 + offset)
      assert.equal(wave.filter((s) => districts[s.pos] === id).length, 1, 'arrival on seed ' + i)
    }
  }
  const g = worldGrid(m, { cleared: [] })
  const t = terrain(m)
  // Walk each finished bridge from approach to approach. Check all
  // movement steps, even the planks between map tiles.
  for (const [a, b] of m.atlas.bridges) {
    for (let x = a - 96; x <= a + 416; x += 8)
      assert(pass(g, node(x, b)), 'bridge ' + a + '/' + b + ' seed ' + i)
    crossings++
  }
  // Independently flood the final grid. A dry footprint on an island
  // without a bridge passed the old placement test on seed 19.
  const seen = g.cells.slice()
  let end = 1
  queue[0] = node(tx(m.sites[0].pos) * 64 + 32, ty(m.sites[0].pos) * 64 + 32)
  seen[queue[0]] = 2
  for (let k = 0; k < end; k++) {
    const p = queue[k]
    for (let j = 0; j < 4; j++) {
      const q = p + step[j]
      if (seen[q] === 1) {
        seen[q] = 2
        queue[end++] = q
      }
    }
  }
  for (const o of g.marks) {
    let live = false
    for (let y = o.t - 64; y <= o.b + 72 && !live; y += 8)
      for (let x = o.l - 72; x <= o.r + 72; x += 8) {
        const n = node(x, y)
        if (seen[n] === 2 && inReach(n, o)) {
          live = true
          break
        }
      }
    assert(live, 'isolated ' + o.i + ' seed ' + i)
    visits++
    const site = m.sites[o.i],
      p = site.pos
    if (o.kind === 'enemy') {
      for (let x = o.x - 32; x <= o.x + 32; x += 8)
        for (let y = o.y - 16; y <= o.y; y += 8)
          assert(t.cells[node(x, y)], 'Enemy ' + o.i + ' seed ' + i)
    } else assert(pass(g, node(tx(p) * 64 + 32, ty(p) * 64 + 32)), site.name + ' seed ' + i)
  }
  for (const p of m.roads)
    assert(seen[node(tx(p) * 64 + 32, ty(p) * 64 + 32)] === 2, 'Road ' + p + ' seed ' + i)
}
console.log('Checked both entrance waves, full rosters, dry footprints and roads on', count, 'seeds')

console.log({ crossings, visits })
