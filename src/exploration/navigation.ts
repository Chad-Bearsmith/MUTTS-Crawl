import { at, X, Y, type Feature, type Level } from '../dungeon/layout.ts'
import type { Belfry } from '../dungeon/explore.ts'

import { width } from '../world/scale.ts'
// Footprints are rebuilt from commands. Tile IDs for dungeon generation
// keep their original stride regardless of the movement grid pitch.
export const pitch = width * 8
export const step = [-pitch, 1, pitch, -1]
export const node = (x: number, y: number) => Math.round(y / 8) * pitch + Math.round(x / 8)
export const px = (n: number) => (n % pitch) * 8,
  py = (n: number) => Math.floor(n / pitch) * 8
export const cell = (n: number) => at(px(n) >> 6, py(n) >> 6)
export const center = (p: number) => node(X(p) * 64 + 32, Y(p) * 64 + 32)
export type Mark = {
  kind: Feature | 'enemy' | 'town' | 'vista' | 'dungeon'
  i: number
  x: number
  y: number
  l: number
  t: number
  r: number
  b: number
}
export type Grid = { cells: Uint8Array; marks: Mark[]; drained: boolean }
const boxes: Record<Feature | 'enemy', number[]> = {
  exit: [0, 90, 29],
  up: [0, 86, 29],
  down: [0, 86, 29],
  merchant: [0, 19, 14],
  secret: [0, 36, 21],
  seal: [0, 53, 20],
  relic: [0, 51, 16],
  chest: [8, 31, 20],
  valve: [-6, 34, 17],
  key: [0, 36, 15],
  bell: [0, 50, 22, 16],
  enemy: [0, 22, 14],
}
export function mark(kind: keyof typeof boxes, p: number, i: number, foot = center(p)): Mark {
  const [offset, w, h, b = 0] = boxes[kind],
    x = px(foot) + offset,
    y = py(foot)
  return { kind, i, x, y, l: x - w, t: y - h, b: y + b, r: x + w }
}
export function inReach(n: number, o: Mark) {
  const x = px(n),
    y = py(n)
  if (['down', 'exit', 'up'].includes(o.kind)) return Math.abs(x - o.x) <= 45 && y > o.b && y <= o.b + 64
  const dist = Math.max(0, o.l - x - 12, x - o.r - 12) + Math.max(0, o.t - y - 6, y - o.b - 6)
  return (
    dist <=
    (o.kind === 'enemy' || o.kind === 'merchant'
      ? 52
      : ['vista', 'town', 'dungeon'].includes(o.kind)
        ? 48
        : 24)
  )
}
export function block(cells: Uint8Array, l: number, t: number, r: number, b: number) {
  const a = Math.ceil((l - 12) / 8),
    z = Math.floor((r + 12) / 8) + 1
  for (let y = Math.ceil((t - 6) / 8); y * 8 <= b + 6; y++) cells.fill(0, y * pitch + a, y * pitch + z)
}
export const pass = (g: Grid, n: number) => g.cells[n] === 1 || (g.drained && g.cells[n] === 2)
export function nearest(g: Grid, n: number, eligible: (o: Mark) => boolean = () => true) {
  return g.marks
    .filter((o) => inReach(n, o) && eligible(o))
    .sort((a, b) => Math.hypot(a.x - px(n), a.y - py(n)) - Math.hypot(b.x - px(n), b.y - py(n)))[0]
}
// Only dynamic occupancy changes on a tick. Cache the static floor and the most
// recent occupancy per map. Never mutate a graph already used by a saved turn.
const dungeonCache = new WeakMap<Level, { base: Uint8Array; grid?: Grid; key?: string }>()
export function dungeonGrid(d: Belfry): Grid {
  const m = d.maps[d.level],
    f = d.floors[d.level]
  let memory = dungeonCache.get(m)
  if (!memory) {
    const base = new Uint8Array(pitch * 8 * (Math.max(...Array.from(m.ground, Y)) + 2))
    for (const p of m.ground) {
      const x0 = X(p) * 64,
        y0 = Y(p) * 64
      for (let x = x0; x < x0 + 64; x += 8)
        for (let y = y0; y < y0 + 64; y += 8) {
          let valid = 1
          for (const u of [x - 12, x + 12])
            for (const v of [y - 6, y + 6]) {
              const t = at(u >> 6, v >> 6)
              if (!m.ground.has(t)) valid = 0
              else if (valid && m.flood.has(t)) valid = 2
            }
          base[node(x, y)] = valid
        }
    }
    memory = { base }
    dungeonCache.set(m, memory)
  }
  const key = f.positions.join(',') + '/' + f.drained
  if (memory.grid && memory.key === key) return memory.grid
  const marks = m.sites.map((s, i) => mark(s.kind, s.pos, i))
  f.positions.forEach((p, i) => {
    if (p) marks.push(mark('enemy', p, i))
  })
  const cells = memory.base.slice()
  for (const o of marks) block(cells, o.l, o.t, o.r, o.b)
  memory.key = key
  return (memory.grid = { marks, cells, drained: f.drained })
}

// All paths use the same four neighbours as a held arrow. A multi-goal search
// stops at the first legal point within reach, never inside an object's base.
export function paths(g: Grid, from: number, goal?: (n: number) => boolean) {
  const queue = new Int32Array(g.cells.length),
    prev = new Int32Array(queue.length)
  if (!pass(g, from)) throw Error('Invalid starting footprint')
  let length = 1
  prev[from] = queue[0] = from
  for (let i = 0; i < length; i++) {
    const p = queue[i]
    if (goal?.(p)) {
      const route: number[] = []
      for (let k = p; k !== from; k = prev[k]) route.push(k)
      return { prev, route: route.reverse() }
    }
    for (const d of step) {
      const t = p + d
      if (!prev[t] && pass(g, t)) {
        prev[t] = p
        queue[length++] = t
      }
    }
  }
  return { prev, route: [] as number[] }
}
// Overworld ground taps have one exact destination. Only reject a tap when
// the entire destination patch has been visited without finding the player.
// Set iteration visits newly added neighbours in order. At the budget, leave
// the decision and the route's tie-breaking to the ordinary forward search.
export function isolatedGround(g: Grid, from: number, to: number): boolean {
  const seen = new Set([to])
  for (const p of seen) {
    if (p === from) return false
    for (const d of step) {
      const next = p + d
      if (!seen.has(next) && pass(g, next)) {
        seen.add(next)
        if (seen.size >= 2048) return false
      }
    }
  }
  return true
}

// A single byte per cell stores the return direction. Only two frontier
// rows stay resident, even if a tap across a river requires a long detour.
const taps = new WeakMap<Grid, Uint8Array>()
export function travelPath(g: Grid, from: number, goal: (p: number) => boolean) {
  if (!pass(g, from)) throw Error('Invalid starting footprint')
  let via = taps.get(g)
  if (!via) {
    via = new Uint8Array(g.cells.length)
    taps.set(g, via)
  } else via.fill(0)
  let current = [from],
    following: number[] = []
  via[from] = 5
  while (current.length) {
    for (const p of current) {
      if (goal(p)) {
        const route: number[] = []
        for (let q = p; q !== from; q -= step[via[q] - 1]) route.push(q)
        return route.reverse()
      }
      for (let k = 0; k < 4; k++) {
        const next = p + step[k]
        if (!via[next] && pass(g, next)) {
          via[next] = k + 1
          following.push(next)
        }
      }
    }
    const swap = current
    current = following
    following = swap
    following.length = 0
  }
  return []
}
export function reachable(prev: Int32Array, o: Mark) {
  for (let y = o.t - 64; y <= o.b + 72; y += 4)
    for (let x = o.l - 72; x <= o.r + 72; x += 4) {
      const p = node(x, y)
      if (prev[p] && inReach(p, o)) return true
    }
  return false
}
