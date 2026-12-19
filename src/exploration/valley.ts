import { geography, markers, placements, banks, extra, noise, clearance } from './geography.js'
import {
  center,
  mark,
  block,
  node,
  px,
  py,
  pass,
  paths,
  inReach,
  type Mark,
  type Grid,
} from './navigation.ts'
import type { MapData, World } from '../world/region.ts'
type Location = {
  x: number
  y: number
  ox: number
  oy: number
  n: number
  i: number
  art: { id: string; w: number; h: number }
  sx: number
  sy: number
  entryX: number
}
type Tree = { type: number; x: number; y: number; ox: number; oy: number; flip: boolean; root: number }
type Landscape = MapData & {
  markers: Location[]
  waterSites: Location[]
  bridges: number[][]
  woodland: Tree[]
}
const widths = [
  [102, 58],
  [95, 56],
  [76, 56],
  [96, 56],
  [42, 37],
  [90, 48],
  [48, 40],
  [79, 34],
]
function prepare(map: MapData) {
  const m: Landscape = geography(map)
  m.markers = markers(m)
  m.waterSites = m.markers.filter((a) => [0, 1, 2, 5].includes(a.n))
  const cells = new Uint8Array(640 * m.height * 8)
  const water = (x: number, y: number, bank: number[]) => {
    for (const [a, b] of m.bridges) {
      const i = x - a
      if (
        i >= -32 &&
        i < 352 &&
        Math.abs(y - b + Math.round(6 * Math.sin(((i + 25) / 370) * Math.PI))) <= 22
      )
        return false
    }
    return (x > bank[0] && x < bank[1]) || extra(m, x, y, noise) > 0
  }
  // Sample the complete leading and trailing edges, including narrow banks.
  for (let y = 72; y < m.height * 64 - 70; y += 8) {
    const rows = [y - 6, y, y + 6].map((v) => ({ v, bank: banks(m, v) }))
    for (let x = 80; x < m.width * 64 - 76; x += 8) {
      const near = (x >= 1480 && x <= 2490) || m.waterSites.some((a) => Math.abs(a.x - x) < 440)
      if (
        !near ||
        rows.every(
          ({ v, bank }) => !water(x - 12, v, bank) && !water(x + 12, v, bank) && !water(x, v, bank)
        )
      )
        cells[node(x, y)] = 1
    }
  }
  const marks: Mark[] = []
  for (const a of m.markers) {
    const { x, y, i, n } = a,
      [hw, h] = widths[n]
    const o = {
      kind: m.sites[i].type,
      i,
      x,
      y,
      l: x - hw,
      r: x + (n === 4 ? 1 : hw),
      t: y - h,
      b: y - (n === 4 ? 5 : 0),
    }
    marks.push(o)
    if (n === 7) {
      block(cells, o.l, o.t, x - 22, y)
      block(cells, x + 20, o.t, o.r, y)
    } else block(cells, o.l, o.t, o.r, o.b)
  }
  m.woodland = []
  const candidates: Tree[] = placements({ ...m, woodland: undefined }, 160)
  for (const t of candidates) {
    const u = [77, 70, 59, 79][t.type]
    t.root = t.ox + (t.flip ? 159 - u : u)
    if (!clearance(m, t) || !cells[node(t.root, t.y - 10)]) continue
    if (
      m.sites.some(
        (s) => Math.abs(px(center(s.pos)) - t.x) < 105 && Math.abs(py(center(s.pos)) - t.y) < 160
      )
    )
      continue
    let covers = false
    for (let j = t.y - 135; j <= t.y + 17; j += 16)
      for (let i = t.x - 93; i <= t.x + 93; i += 16)
        if (m.roads.has((i >> 6) + (j >> 6) * 80)) {
          covers = true
          break
        }
    if (covers) continue
    block(cells, t.root - 19, t.y - 27, t.root + 19, t.y + 7)
    m.woodland.push(t)
  }
  return { m, cells, marks }
}
const cache = new WeakMap<MapData, ReturnType<typeof prepare> & { key?: string; grid?: Grid }>()
export function terrain(map: MapData) {
  if (!cache.has(map)) cache.set(map, prepare(map))
  return cache.get(map)!
}
export function worldGrid(map: MapData, w: World): Grid {
  const t = terrain(map),
    key = w.cleared.join(',')
  if (t.grid && key === t.key) return t.grid
  const cells = t.cells.slice(),
    marks = t.marks.slice()
  map.sites.forEach((s, i) => {
    if (s.type !== 'enemy' || w.cleared.includes(i)) return
    const o = mark('enemy', s.pos, i)
    marks.push(o)
    block(cells, o.x - 32, o.y - 20, o.x + 32, o.y + 3)
  })
  t.key = key
  return (t.grid = { cells, marks, drained: false })
}
export function departure(map: MapData, w: World) {
  const g = worldGrid(map, w),
    n = center(map.sites[w.town].pos)
  if (pass(g, n)) {
    const town = g.marks.find((o) => o.i === w.town)!
    const route = paths(
      g,
      n,
      (p) =>
        inReach(p, town) && py(p) > town.b + 16 && py(p) <= town.b + 48 && Math.abs(px(p) - town.x) < 40
    ).route
    return route.at(-1) ?? n
  }
  throw Error('Town exit obstructed')
}
