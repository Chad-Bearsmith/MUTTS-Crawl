import {
  geography,
  markers,
  placements,
  banks,
  shoreline,
  extra,
  noise,
  clearance,
} from './geography.js'
import {
  center,
  pitch,
  travelPath,
  mark,
  block,
  node,
  px,
  py,
  pass,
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
function worldCenter(map: MapData, p: number) {
  return map.atlas ? node((p % map.width) * 64 + 32, Math.floor(p / map.width) * 64 + 32) : center(p)
}
// Fill long dry spans, then sample only the banks and the short channels at
// water-dependent sites. Use the very same pixel profiles as the painter.
function floodplain(m: Landscape, cells: Uint8Array) {
  const bottom = m.height * 64 - 70
  for (let y = 72; y < bottom; y += 8) cells.fill(1, node(80, y), node(m.width * 64 - 72, y))
  const { depth } = m.atlas!
  // A foot sample cannot interpolate beyond the surrounding 3×3 tile
  // centers. Skip wholly dry blocks, clear deep interiors in row spans.
  for (let j = 1; j < m.height - 1; j++)
    for (let i = 1; i < m.width - 1; i++) {
      const p = j * m.width + i
      let hi = -Infinity,
        lo = Infinity
      for (let v = p - m.width; v <= p + m.width; v += m.width) {
        hi = Math.max(hi, depth[v - 1], depth[v], depth[v + 1])
        lo = Math.min(lo, depth[v - 1], depth[v], depth[v + 1])
      }
      if (hi < -14) continue
      for (let y = j * 64; y < j * 64 + 64; y += 8) {
        if (lo > 14) {
          cells.fill(0, node(i * 64, y), node((i + 1) * 64, y))
          continue
        }
        for (let x = i * 64; x < i * 64 + 64; x += 8) {
          for (let v = y - 6; v <= y + 6; v += 6) {
            if (shoreline(m, x - 12, v) > 0 || shoreline(m, x, v) > 0 || shoreline(m, x + 12, v) > 0) {
              cells[node(x, y)] = 0
              break
            }
          }
        }
      }
    }
  for (const [a, b] of m.bridges)
    for (let i = -16; i < 340; i += 8) {
      const arch = Math.round(6 * Math.sin(((i + 25) / 370) * Math.PI))
      for (let dy = -24; dy <= 16; dy += 8) if (Math.abs(dy + arch) <= 16) cells[node(a + i, b + dy)] = 1
    }
  for (const site of m.waterSites) {
    const local = { ...m, waterSites: [site] }
    // Adjacent supports share samples. Project a wet pixel on each
    // of the three sampled edges back to the affected player centers.
    const left = Math.max(16, Math.floor((site.x - 520) / 8) * 8),
      right = Math.min(m.width * 64 - 16, site.x + 520)
    for (let y = Math.floor((site.y - 390) / 8) * 8; y < site.y + 390; y += 8) {
      for (let x = left; x <= right; x += 4) {
        if (
          extra(local, x, y, noise) <= 0 &&
          extra(local, x, y - 6, noise) <= 0 &&
          extra(local, x, y + 6, noise) <= 0
        )
          continue
        if (x % 8 === 0) cells[node(x, y)] = 0
        else {
          cells[node(x - 12, y)] = 0
          cells[node(x + 12, y)] = 0
        }
      }
    }
  }
}
const banksCache = new WeakMap<NonNullable<MapData['atlas']>, Uint8Array>()
function prepare(map: MapData) {
  const m: Landscape = geography(map)
  m.markers = markers(m)
  m.waterSites = m.markers.filter((a) => [0, 1, 2, 5].includes(a.n))
  if (map.atlas) {
    // Flooded ruins have standing water before an entrance opens. Activating
    // an entrance adds its footprint without changing any lake or shoreline.
    for (const basin of markers({ ...m, sites: map.atlas.basins })) {
      if (!m.waterSites.some((a) => a.x === basin.x && a.y === basin.y)) m.waterSites.push(basin)
    }
  }
  const cells = new Uint8Array(pitch * m.height * 8)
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
  if (m.atlas) {
    const banks = banksCache.get(m.atlas)
    if (banks) cells.set(banks)
    else {
      floodplain(m, cells)
      banksCache.set(m.atlas, cells.slice())
    }
  } else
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
    if ((!m.atlas && !clearance(m, t)) || !cells[node(t.root, t.y - 10)]) continue
    if (
      !m.atlas &&
      m.sites.some(
        (s) => Math.abs(px(center(s.pos)) - t.x) < 105 && Math.abs(py(center(s.pos)) - t.y) < 160
      )
    )
      continue
    let covers = false
    for (let j = t.y - 135; j <= t.y + 17; j += 16)
      for (let i = t.x - 93; i <= t.x + 93; i += 16)
        if (m.roads.has((i >> 6) + (j >> 6) * (m.atlas ? m.width : 80))) {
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
    const o = mark('enemy', s.pos, i, worldCenter(map, s.pos))
    marks.push(o)
    block(cells, o.x - 32, o.y - 20, o.x + 32, o.y + 3)
  })
  t.key = key
  return (t.grid = { cells, marks, drained: false })
}
export function departure(map: MapData, w: World) {
  const g = worldGrid(map, w),
    n = worldCenter(map, map.sites[w.town].pos)
  if (pass(g, n)) {
    const town = g.marks.find((o) => o.i === w.town)!
    const route = travelPath(
      g,
      n,
      (p) =>
        inReach(p, town) && py(p) > town.b + 16 && py(p) <= town.b + 48 && Math.abs(px(p) - town.x) < 40
    )
    return route.at(-1) ?? n
  }
  throw Error('Town exit obstructed')
}
