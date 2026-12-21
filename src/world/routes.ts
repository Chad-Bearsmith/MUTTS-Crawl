import { width as W, height as H, tx, ty } from './scale.ts'
import { area, range, square, steps, type Roll } from './watershed.ts'
import { noise } from '../exploration/geography.js'

export function woodland(seed: number, districts: Uint8Array, roll: Roll) {
  const cover = new Uint8Array(area)
  const r = roll('woods')
  const bias = Array.from({ length: 8 }, () => r.draw(14) - 6)
  for (let p = 0; p < area; p++) {
    const x = tx(p),
      y = ty(p)
    const broad = noise(x / 24, y / 19, seed),
      fine = noise(x / 6, y / 7, seed + 143)
    cover[p] = Math.max(
      2,
      Math.min(46, Math.round(bias[districts[p]] + (broad - 0.45) * 46 + (fine - 0.5) * 25 + 10))
    )
  }
  return cover
}

// Choose real walking distances to a local entrance, accounting for water.
// Limit these searches to the neighbourhood of a town.
function reach(dry: Uint8Array, start: number) {
  const todo = new Int32Array(area),
    dist = new Uint8Array(area).fill(255)
  todo[0] = start
  dist[start] = 0
  let end = 1
  for (let i = 0; i < end; i++) {
    const p = todo[i]
    if (dist[p] >= 110) continue
    for (const d of steps) {
      const q = p + d
      if (!dry[q] || dist[q] !== 255) continue
      todo[end++] = q
      dist[q] = dist[p] + 1
    }
  }
  return dist
}
export function settle(
  roll: Roll,
  districts: Uint8Array,
  depth: Int16Array,
  dry: Uint8Array,
  bridges: number[]
) {
  const sites: number[][] = Array.from({ length: 8 }, () => [])
  const reserved: number[] = []
  const pools = sites.map(() => [] as number[])
  for (let p = 0; p < area; p++) {
    if (!dry[p] || tx(p) < 12 || tx(p) >= W - 12 || ty(p) < 12 || ty(p) >= H - 12) continue
    if (depth[p] > -245 || bridges.some((q) => square(p, q) < 11)) continue
    const r = districts[p]
    if ([5, -5, 5 * W, -5 * W].some((d) => districts[p + d] !== r || depth[p + d] > 0)) continue
    pools[r].push(p)
  }
  for (let id = 0; id < 8; id++) {
    const draw = roll('sites/' + id),
      local = sites[id],
      candidates = pools[id]
    if (!candidates.length) return
    // ferry, mill, belfry, kiln, orchard, weir, windmill, arch, two reserves
    const pick = (score: (p: number) => number, spread: number) => {
      let best = -Infinity,
        choice = -1
      for (let j = 0; j < 500; j++) {
        const p = draw.pick(candidates)
        if (reserved.some((q) => square(p, q) < 16)) continue
        let gap = spread
        for (const q of local) gap = Math.min(gap, range(p, q))
        const value = score(p) + 1.7 * gap + draw.draw(12)
        if (value > best) {
          choice = p
          best = value
        }
      }
      if (choice >= 0) {
        local.push(choice)
        reserved.push(choice)
      }
      return choice
    }
    // At wet sites the approved tributaries leave toward the outside edge
    // of the illustration. Prefer that edge facing a nearby channel.
    const shore = (p: number, side: number) => Math.min(0, depth[p + side * 8] / 42)
    const ferry = pick((p) => shore(p, -1), 0)
    if (ferry < 0) return
    const a = reach(dry, ferry)
    const spacing = 65 + draw.draw(30)
    const mill = pick((p) => shore(p, 1) - Math.abs(a[p] - spacing), 50)
    if (mill < 0 || a[mill] > 108) return
    const b = reach(dry, mill)
    for (const measure of draw.draw(2) ? [a, b] : [b, a]) {
      const desired = 46 + draw.draw(18)
      const selected = pick(
        (p) => -1.5 * Math.abs(measure[p] - desired) + (local.length === 2 ? shore(p, -1) * 0.55 : 0),
        36
      )
      if (selected < 0 || measure[selected] > 70) return
    }
    for (let k = 4; k < 10; k++) {
      if (pick((p) => (k === 5 ? shore(p, 1) : k === 8 ? shore(p, -1) * 0.5 : 0), k >= 8 ? 38 : 48) < 0)
        return
    }
  }
  // Protect the offset art and tributary profiles, even for future arrivals.
  // Keep the approach itself open north/south and on its inward side.
  for (const region of sites)
    for (const [k, p] of region.entries()) {
      const side = [-1, 1, -1, 1, -1, 1, -1, 1, -1, 1][k]
      const width = [10, 10, 8, 5, 4, 10, 4, 5, 8, 5][k]
      for (let i = 1; i <= width; i++) for (let j = -6; j <= 6; j++) dry[p + i * side + j * W] = 0
    }
  return sites
}
type Edge = { a: number; b: number; p: number; q: number; cost: number }
export function roadNetwork(
  roll: Roll,
  sites: number[][],
  dry: Uint8Array,
  cover: Uint8Array,
  depth: Int16Array
) {
  // Start a path search at every destination. Where two searches meet we
  // get a candidate link, including its exact dry route and movement cost.
  const roots = sites.flat()
  const cost = new Uint32Array(area).fill(0xffffffff),
    owner = new Int16Array(area).fill(-1)
  const prev = new Int32Array(area).fill(-1)
  const queue: number[][] = [[]]
  roots.forEach((p, i) => {
    cost[p] = 0
    owner[p] = i
    queue[0].push(p)
  })
  for (let c = 0; c < queue.length; c++) {
    const row = queue[c]
    if (!row) continue
    for (const p of row) {
      if (cost[p] !== c) continue
      for (const d of steps) {
        const q = p + d
        if (!dry[q]) continue
        // Prefer broad turns around groves, with some shoreline trails.
        const w =
          c +
          8 +
          (cover[q] >> 2) +
          (prev[p] !== -1 && p - prev[p] !== d ? 21 : 0) +
          (depth[q] > -125 && depth[q] <= 0 ? 4 : 0)
        if (w >= cost[q]) continue
        owner[q] = owner[p]
        prev[q] = p
        cost[q] = w
        ;(queue[w] ??= []).push(q)
      }
    }
  }
  const n = roots.length
  const candidates = new Map<number, Edge>()
  for (let p = W; p < area - W; p++) {
    const a = owner[p]
    if (a < 0) continue
    for (const q of [p + 1, p + W]) {
      const b = owner[q]
      if (b < 0 || a === b) continue
      const key = Math.min(a, b) * n + Math.max(a, b)
      const value =
        cost[p] + cost[q] + (prev[p] === 2 * p - q ? 0 : 21) + (prev[q] === 2 * q - p ? 0 : 21)
      if ((candidates.get(key)?.cost ?? Infinity) > value)
        candidates.set(key, { a, b, p, q, cost: value })
    }
  }
  const edges = [...candidates.values()].sort((a, b) => a.cost - b.cost)
  const roads = new Set<number>()
  // Maintain all-pairs travel costs. First connect all 80 sites, then add
  // alternate routes only where the existing detour is long enough.
  const dist = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity))
  )
  const add = ({ a, b, p, q, cost }: Edge) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        dist[i][j] = Math.min(dist[i][j], dist[i][a] + cost + dist[b][j], dist[i][b] + cost + dist[a][j])
    for (let t of [p, q])
      while (t !== -1) {
        roads.add(t)
        t = prev[t]
      }
  }
  for (const e of edges) if (!Number.isFinite(dist[e.a][e.b])) add(e)
  if (!dist[0].every(Number.isFinite)) return
  const r = roll('links')
  const stretch = sites.map(() => 1.72 + r.draw(100) / 100)
  for (const e of edges) {
    const limit = stretch[Math.floor(e.a / 10)]
    if (dist[e.a][e.b] > limit * e.cost) add(e)
  }
  // A reserved entrance may not open for a long time. Avoid sending a
  // traveller down a long unmarked dead end during the opening Journey.
  for (const [i, root] of roots.entries()) {
    if (i % 10 < 8 || steps.filter((d) => roads.has(root + d)).length > 1) continue
    const extra = edges.find((e) => (e.a === i || e.b === i) && dist[e.a][e.b] > e.cost)
    if (extra) add(extra)
  }
  // A candidate bridge might not have received a road. Recheck distances
  // against only the built crossings and the actual settlement footprints.
  for (let p = 0; p < area; p++) if (depth[p] > 0 && !roads.has(p)) dry[p] = 0
  const distToDoor = new Uint8Array(area).fill(255)
  const todo = new Int32Array(area)
  let end = 0
  for (const row of sites)
    for (const p of row.slice(2, 4)) {
      todo[end++] = p
      distToDoor[p] = 0
    }
  for (let i = 0; i < end; i++) {
    const p = todo[i]
    if (distToDoor[p] >= 74) continue
    for (const d of steps) {
      const q = p + d
      if (!dry[q] || distToDoor[q] !== 255) continue
      distToDoor[q] = distToDoor[p] + 1
      todo[end++] = q
    }
  }
  if (sites.some(([a, b]) => distToDoor[a] === 255 || distToDoor[b] === 255)) return
  return roads
}

// Reserve a real off-road approach for each encounter. A nearby bank alone
// is insufficient: the path may be on the opposite side of an unbridged channel.
export function approaches(roads: Set<number>, dry: Uint8Array) {
  const todo = new Int32Array(area),
    prior = new Int32Array(area).fill(-1)
  let end = 0
  for (const p of roads) {
    todo[end++] = p
    prior[p] = p
  }
  let front = 0
  for (let distance = 0; distance < 32; distance++) {
    const last = end
    while (front < last) {
      const p = todo[front++]
      for (const d of steps) {
        const q = p + d
        if (!dry[q] || prior[q] !== -1) continue
        todo[end++] = q
        prior[q] = p
      }
    }
  }
  return prior
}
