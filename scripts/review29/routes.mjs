// Matched seeds. Road lengths count tile centers. An uninterrupted straight
// run can pass a junction, but never turns. The cycle count uses planar
// bounded faces, excluding small voids left by a fork rejoining itself.
import { atlas } from '../../src/world/atlas.ts'
import { width, height, tx } from '../../src/world/scale.ts'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const series = {}
const stats = (k, v) => (series[k] ??= []).push(v)
let previous
const size = width * height
const offsets = [1, -1, width, -width]
function flood(m, roads) {
  const seen = new Uint8Array(size),
    queue = new Int32Array(size)
  let count = 0
  for (let i = 0; i < size; i++) {
    if (seen[i] || +m.roads.has(i) !== roads) continue
    let n = 1
    queue[0] = i
    seen[i] = 1
    for (let k = 0; k < n; k++) {
      const p = queue[k]
      for (const d of offsets) {
        const q = p + d
        if (q < 0 || q >= size || seen[q] || Math.abs(tx(q) - tx(p)) > 1 || +m.roads.has(q) !== roads)
          continue
        seen[q] = 1
        queue[n++] = q
      }
    }
    if (roads || (i !== 0 && n >= 100)) count++
  }
  return count
}
for (let seed = 0; seed < Number(process.argv[2] ?? 32); seed++) {
  const m = atlas(seed)
  const spans = []
  for (const p of m.roads)
    for (const d of [1, width]) {
      if (m.roads.has(p - d) || !m.roads.has(p + d)) continue
      let len = 2
      while (m.roads.has(p + d * len)) len++
      spans.push(len)
    }
  assert.equal(flood(m, 1), 1, 'road network seed ' + seed)
  for (const o of m.sites) if (o.type !== 'enemy') assert(m.roads.has(o.pos))
  stats('longestStraight', Math.max(...spans))
  stats('straightOver40', spans.filter((v) => v >= 40).length)
  stats('loops', flood(m, 0))
  stats('roads', m.roads.size)
  stats('water', m.water.size)
  const mask = new Uint8Array(size)
  for (const [items, v] of [
    [m.trees, 1],
    [m.water, 2],
    [m.roads, 3],
  ])
    for (const p of items) mask[p] = v
  for (const type of [2, 3]) {
    if (seed) {
      let inter = 0,
        all = 0
      for (let p = 0; p < size; p++) {
        if (mask[p] === type && previous[p] === type) inter++
        if (mask[p] === type || previous[p] === type) all++
      }
      stats(type === 2 ? 'waterOverlapPercent' : 'roadOverlapPercent', (100 * inter) / all)
    }
  }
  previous = mask
  if (process.env.CHARTS && [0, 1, 2, 3, 13, 17].includes(seed)) {
    const chart = mask.slice()
    for (const s of m.sites)
      if (s.type === 'town' || s.type === 'dungeon') chart[s.pos] = s.type === 'town' ? 4 : 5
    writeFileSync(process.env.CHARTS + seed + '.bin', chart)
  }
}
for (const [key, values] of Object.entries(series)) {
  values.sort((a, b) => a - b)
  console.log(
    key,
    ...[0, 0.5, 0.9, 1].map((q) => +values[Math.round((values.length - 1) * q)].toFixed(2))
  )
}
