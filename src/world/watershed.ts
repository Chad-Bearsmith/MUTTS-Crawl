// Review 29b. Distances are signed native pixels (+ water), at tile centers.
// The painter and footprint sampler interpolate the same field. No tile art
// or rotations of the horizontal timber crossing are needed.
import { derive } from '../dungeon/layout.ts'
import { stream } from '../rules/construction.ts'
import { width as W, height as H, tx, ty, tile } from './scale.ts'
export const area = W * H
export const steps = [1, -1, W, -W]
export type Roll = (key: string) => ReturnType<typeof stream>
export const streams =
  (seed: number, attempt: number): Roll =>
  (key) =>
    stream(derive(seed, 'watershed/2/' + attempt + '/' + key))
export const range = (a: number, b: number) => Math.abs(tx(a) - tx(b)) + Math.abs(ty(a) - ty(b))
export const square = (a: number, b: number) =>
  Math.max(Math.abs(tx(a) - tx(b)), Math.abs(ty(a) - ty(b)))

export function catchments(roll: Roll) {
  // Grow eight connected regions out from staggered settlement areas.
  const r = roll('districts')
  const nuclei = Array.from({ length: 8 }, (_, id) =>
    tile(29 + 96 * (id % 4) + r.draw(39), 40 + 128 * (id >> 2) + r.draw(49))
  )
  const districts = new Uint8Array(area)
  for (let p = 0; p < area; p++) {
    let score = Infinity
    for (let id = 0; id < 8; id++) {
      const dx = tx(p) - tx(nuclei[id]),
        dy = ty(p) - ty(nuclei[id])
      const d = dx * dx + dy * dy
      if (d < score) {
        score = d
        districts[p] = id
      }
    }
  }
  // A one-tile sliver of a Voronoi region can touch only diagonally.
  const seen = new Uint8Array(area),
    todo = new Int32Array(area)
  for (const start of nuclei) {
    todo[0] = start
    seen[start] = 1
    let end = 1
    for (let i = 0; i < end; i++) {
      const p = todo[i]
      for (const d of steps) {
        const q = p + d
        if (seen[q] || districts[q] !== districts[p] || Math.abs(tx(q) - tx(p)) > 1) continue
        seen[q] = 1
        todo[end++] = q
      }
    }
  }
  for (let p = 0; p < area; p++)
    if (!seen[p]) {
      const q = steps.map((d) => p + d).find((q) => seen[q] && Math.abs(tx(q) - tx(p)) <= 1)
      if (q === undefined) return
      seen[p] = 1
      districts[p] = districts[q]
    }
  return { districts, nuclei }
}
type Point = [number, number]
export function watershed(roll: Roll, nuclei: number[]) {
  const r = roll('water')
  const depth = new Int16Array(area).fill(-1024)
  function pool(cx: number, cy: number, rx: number, ry: number, angle = 0) {
    const radius = Math.max(rx, ry) + 6,
      co = Math.cos(angle),
      si = Math.sin(angle)
    for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(cy + radius, H - 1); y++)
      for (let x = Math.max(0, Math.floor(cx - radius)); x <= Math.min(cx + radius, W - 1); x++) {
        const u = ((x - cx) * co + (y - cy) * si) / rx,
          v = ((y - cy) * co - (x - cx) * si) / ry
        const p = tile(x, y)
        depth[p] = Math.max(depth[p], Math.round(64 * Math.min(rx, ry) * (1 - Math.sqrt(u * u + v * v))))
      }
  }
  // Midpoint displacement creates long bends as well as small meanders.
  function course(a: Point, b: Point, rad: number, curve: number) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      span = Math.hypot(dx, dy)
    if (span < 4) {
      for (let i = 0; i <= 4; i++) pool(a[0] + (dx * i) / 4, a[1] + (dy * i) / 4, rad, rad)
      return
    }
    const drift = (r.draw(201) - 100) * curve * 0.01
    const pinch = (v: number, extent: number, lo: number, hi: number) =>
      Math.min(Math.max(extent - 10, hi), Math.max(Math.min(9, lo), v))
    const mid: Point = [
      pinch(a[0] + dx / 2 - dy * drift, W, Math.min(a[0], b[0]), Math.max(a[0], b[0])),
      pinch(a[1] + dy / 2 + dx * drift, H, Math.min(a[1], b[1]), Math.max(a[1], b[1])),
    ]
    const next = Math.max(0.105, curve * 0.86)
    course(a, mid, rad, next)
    course(mid, b, rad, next)
  }
  const lake = (p: Point, size: number) => {
    const angle = r.draw(315) / 100
    pool(...p, size, size * 0.62, angle)
    for (let i = 0; i < 5; i++) {
      const t = (r.draw(201) - 100) * 0.009 * size
      pool(
        p[0] + Math.cos(angle) * t + r.draw(7) - 3,
        p[1] + Math.sin(angle) * t + r.draw(7) - 3,
        size * 0.57,
        size * 0.35,
        angle + r.draw(101) / 100 - 0.5
      )
    }
  }
  const mirror = r.draw(2)
  const anchor = (x: number, y: number): Point => [mirror ? W - 1 - x : x, y]
  // One trunk with a shifting watershed divide. Side courses can open to the
  // outer sea, finish in a headwater lake, or remain separate basins.
  const shape = r.draw(4)
  const start = 52 + r.draw(152),
    end = shape === 1 ? 54 + r.draw(126) : 180 + r.draw(155)
  const bends: Point[] = [anchor(start, -12)]
  for (let j = 1; j <= 4; j++) {
    const x = Math.round((start * (5 - j) + end * j) / 5) + r.draw(83) - 41
    bends.push(anchor(x, 51 * j + r.draw(21) - 10))
  }
  bends.push(anchor(end, H + 12))
  // Alternate long rivers, estuaries, split deltas and chains of lakes.
  if (shape === 1) bends[0] = anchor(start, 21)
  if (shape === 3) bends[5] = anchor(end, H - 23)
  for (let j = 1; j < bends.length; j++) {
    if (shape === 3 && j === 3) continue
    course(bends[j - 1], bends[j], 2.45 + r.draw(7) / 10, 0.24)
  }
  if (shape === 1) lake(bends[0], 18 + r.draw(8))
  if (shape === 2) {
    const fork = anchor(end > 244 ? end - 95 : end + 82, H + 12)
    course(bends[3], fork, 2.26, 0.28)
    lake(bends[5], 24 + r.draw(9))
  }
  if (shape === 3) for (const j of [2, 3, 5]) lake(bends[j], 12 + r.draw(11))
  lake(bends[1 + r.draw(4)], 9 + r.draw(10))
  const outlets = r.draw(4)
  for (let side = 0; side < 2; side++) {
    const bx = side ? W - 1 : 0
    const arms = 1 + r.draw(3)
    for (let j = 0; j < arms; j++) {
      const y = Math.round(((j + 0.25 + r.draw(51) / 100) * H) / arms)
      const origin = bends[1 + r.draw(4)]
      const toEdge = !!(outlets & (1 << side)) && j === side % arms
      const target: Point = [
        toEdge ? (side ? W + 10 : -10) : Math.round(bx + (origin[0] - bx) * 0.17),
        y,
      ]
      const mid: Point = [Math.round(origin[0] * 0.42 + target[0] * 0.58), y + r.draw(59) - 29]
      if (r.draw(4)) course(origin, mid, 1.9 + r.draw(6) / 10, 0.22)
      else lake(mid, 9 + r.draw(11))
      course(mid, target, 1.55 + r.draw(7) / 10, 0.21)
      const basin = toEdge || r.draw(2) ? mid : target
      lake(basin, 8 + r.draw(10))
    }
  }
  // Inland regions can have strings of smaller ponds or a dry, wooded upland.
  for (const p of nuclei) {
    const offset = tile(tx(p) + r.draw(39) - 19, ty(p) + r.draw(39) - 19)
    if (depth[offset] > -500 || r.draw(4) === 0) continue
    const a: Point = [tx(offset), ty(offset)]
    lake(a, 6 + r.draw(7))
    if (r.draw(2)) {
      const b: Point = [a[0] + r.draw(51) - 25, a[1] + r.draw(39) - 19]
      lake(b, 4 + r.draw(5))
      if (r.draw(2)) course(a, b, 1.36, 0.18)
    }
  }
  // Select narrow reaches, then regularize just the landing and deck width.
  // Approaches have a protected dry tile on each side. Reserve horizontal
  // spans explicitly so a road along the bank never implies a crossing.
  const spans: number[] = []
  for (let y = 8; y < H - 8; y++)
    for (let x = 10; x < W - 10; x++) {
      const p = tile(x, y)
      if (depth[p] <= 0 || depth[p - 1] > 0) continue
      let len = 1
      while (len <= 7 && depth[p + len] > 0) len++
      if (len < 3 || len > 7) continue
      const c = p + (len >> 1)
      if ([-W, 0, W].every((d) => depth[c + d] > 24 && depth[c + d - 5] < -32 && depth[c + d + 5] < -32))
        spans.push(c)
    }
  const bridges: number[] = []
  while (spans.length) {
    const i = r.draw(spans.length),
      p = spans[i]
    spans[i] = spans.at(-1)!
    spans.pop()
    if (bridges.some((q) => square(p, q) < 26)) continue
    bridges.push(p)
    for (const d of [-W, 0, W])
      for (let dx = -4; dx <= 4; dx++) depth[p + d + dx] = 160 - 64 * Math.abs(dx)
  }
  const water = new Set<number>()
  const dry = new Uint8Array(area)
  for (let p = 0; p < area; p++) {
    if (depth[p] > 0) water.add(p)
    if (tx(p) >= 4 && tx(p) < W - 4 && ty(p) >= 4 && ty(p) < H - 4 && depth[p] < -49) dry[p] = 1
  }
  for (const p of bridges)
    for (let dx = -3; dx <= 3; dx++) {
      dry[p + dx] = 1
      dry[p + dx + W] = dry[p + dx - W] = 0
    }
  // Only the largest connected land network is eligible for sites. Small
  // islands may be scenery. No travel objective can be stranded there.
  const connected = new Int32Array(area),
    queue = new Int32Array(area)
  let largest = -1,
    total = 0
  for (let p = 0; p < area; p++) {
    if (!dry[p] || connected[p]) continue
    let end = 1
    queue[0] = p
    connected[p] = p
    for (let i = 0; i < end; i++)
      for (const d of steps) {
        const q = queue[i] + d
        if (!dry[q] || connected[q]) continue
        connected[q] = p
        queue[end++] = q
      }
    if (end > total) {
      largest = p
      total = end
    }
  }
  if (total < area * 0.77) return
  for (let p = 0; p < area; p++) if (connected[p] !== largest) dry[p] = 0
  return { depth, water, dry, bridges: bridges.filter((p) => dry[p]) }
}
