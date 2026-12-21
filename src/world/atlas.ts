// Review 29 · geography is independent of the encounter, cast and reward streams.
import { derive } from '../dungeon/layout.ts'
import { streams, watershed, catchments, square } from './watershed.ts'
import { settle, woodland, roadNetwork, approaches } from './routes.ts'
import type { EnemyPackage } from '../rules/creation.ts'
import { encounterKind } from '../encounters/scaling.ts'
import type { MapData, Stop } from './region.ts'
import { width, height, tile, tx, ty, regions } from './scale.ts'

export type Geography = {
  districts: Uint8Array
  depth: Int16Array
  bridges: number[][]
  basins: Stop[]
}
const names = [
  'Bellwater',
  'Goldhill',
  'Reed Quay',
  'Rushford',
  'Glassport',
  'Prism Mill',
  'Dusk Ferry',
  'Westmill',
  'Bellhaven',
  'Chime Hill',
  'Pearbank',
  'Cider Mill',
  'Amber Quay',
  'Barley Hill',
  'Cinderport',
  'Coalbrook',
]
export const atlasTown = (i: number) => names[i]
const sights = [
  [
    'Orchard',
    'Silver fruit falls upward here. The pickers leave their baskets tangled in the branches.',
  ],
  ['Weir', 'Every new keeper hangs a lantern here. Watch for the high water mark on the posts.'],
  ['Mill', 'A sparrow sets the sails by tugging a silver thread. The miller pays in grain.'],
  ['Arch', 'The red glow comes from the flooded works. Even in winter the stone stays warm.'],
]
const motifs = ['Moon', 'Reed', 'Crystal', 'Westwind', 'Chime', 'Quince', 'Amber', 'Ember']
const maxExtra = 16
export function atlas(seed: number, arrivals = 0, tiers: EnemyPackage[] = [], initial = 2): MapData {
  // Discard a layout if a confluence cuts off an approach. Other streams
  // (builds, drops, inhabitants) never depend on retries or path search.
  for (let attempt = 0; attempt < 24; attempt++) {
    const m = generate(seed, arrivals, tiers, initial, attempt)
    if (m) return m
  }
  throw Error('Unreachable regional layout ' + seed)
}
function generate(
  seed: number,
  arrivals: number,
  tiers: EnemyPackage[],
  initial: number,
  attempt: number
): MapData | undefined {
  const roll = streams(seed, attempt)
  const regionsMap = catchments(roll)
  if (!regionsMap) return
  const { districts, nuclei } = regionsMap
  const channels = watershed(roll, nuclei)
  if (!channels) return
  const { depth, water, dry } = channels
  const sites = settle(roll, districts, depth, dry, channels.bridges)
  if (!sites) return
  const canopy = woodland(derive(seed, 'groves'), districts, roll)
  const roads = roadNetwork(roll, sites, dry, canopy, depth)
  if (!roads) return
  const trees = new Set<number>()
  const bridges = channels.bridges
    .filter((p) => roads.has(p))
    .map((p) => [(tx(p) - 2) * 64, ty(p) * 64 + 32])
  const prior = approaches(roads, dry)
  const clearPath = new Set<number>()
  const occupied = sites.flat()
  const candidates = sites.map(() => [] as number[])
  for (const p of roads) candidates[districts[p]].push(p)
  const allDoors: Stop[] = []
  const towns: Stop[] = [],
    doors: Stop[] = [],
    views: Stop[] = [],
    foes: Stop[] = [],
    reserve: Stop[] = []
  for (const [id, points] of sites.entries()) {
    const motif = motifs[id]
    for (const side of [0, 1]) {
      const i = id * 2 + side
      towns.push({
        type: 'town',
        id: i,
        art: side,
        pos: points[side],
        name: names[i],
        story: side ? 'Waterwheels turn below the mill.' : 'Lanterns mark the ferry landing.',
      })
    }
    const first = roll('first/' + id).draw(2)
    for (const k of [0, 1]) {
      const kiln = !!k
      const regular = initial === 2 || k === first
      const name = id === 0 ? (k ? 'Sunken Kiln' : 'Flooded Belfry') : motif + (k ? ' Kiln' : ' Belfry')
      allDoors.push({
        type: 'dungeon',
        kiln,
        pos: points[k + 2],
        art: k ? 3 : 2,
        name,
        story: k
          ? 'Quenching channels feed a furnace beneath the river.'
          : 'From beneath the water, a bronze bell calls the hour.',
      })
      if (regular) doors.push(allDoors.at(-1)!)
      // At most two new entrances per district. Space for each is reserved
      // during generation, before any Journey can stand near the approaches.
      reserve.push({
        type: 'dungeon',
        kiln,
        art: k ? 3 : 2,
        name: motif + (k ? ' Deep Works' : ' Lost Bell'),
        pos: points[k + 8],
        story: k
          ? 'A newly opened stair descends to the flooded works.'
          : 'A bell sounds across the marsh. The hidden stair is open.',
      })
    }
    const spots = points.slice(4, 8)
    for (const [k, pos] of spots.entries()) {
      const name =
        id === 0
          ? ['Moon Orchard', 'Lantern Weir', 'Westwind Mill', 'Glassmakers’ Arch'][k]
          : motif + ' ' + sights[k][0]
      views.push({ type: 'vista', art: 4 + k, pos, name, story: sights[k][1] })
    }
    const enemy = roll('foes/' + id)
    const nearby = candidates[id]
    if (!nearby.length) return
    for (let n = 0; n < 12; n++) {
      let done = false
      for (let t = 0; t < 1024; t++) {
        const anchor = enemy.pick(nearby)
        const radius = t > 100 ? 38 : n < 9 ? 5 : 24
        const x = tx(anchor) + enemy.draw(radius * 2 + 1) - radius
        const y = ty(anchor) + enemy.draw(radius * 2 + 1) - radius
        const pos = tile(x, y)
        if (x < 6 || x >= width - 6 || y < 7 || y >= height - 7 || districts[pos] !== id || !dry[pos])
          continue
        if (depth[pos] > -145 || roads.has(pos) || occupied.some((q) => square(pos, q) < 12)) continue
        if (prior[pos] < 0 || clearPath.has(pos)) continue
        const trail = []
        let blocked = false
        for (let q = prior[pos]; prior[q] !== q; q = prior[q]) {
          if (foes.some((s) => square(q, s.pos) < 2)) {
            blocked = true
            break
          }
          trail.push(q)
        }
        if (blocked) continue
        for (const q of trail) clearPath.add(q)
        const stage =
          depth[pos] > -355
            ? 'causeway'
            : canopy[pos] > 22
              ? 'meadow'
              : id === 7 || id === 2
                ? 'forge'
                : 'bellwater'
        foes.push({
          type: 'enemy',
          tier: 'Basic Foe',
          kind: 'Skirmish',
          stage,
          pos,
          name: 'Skirmish',
          story: 'Inspect this Enemy before choosing to fight.',
        })
        occupied.push(pos)
        done = true
        break
      }
      if (!done) return
    }
  }
  const fixed = [...towns, ...doors, ...views, ...foes]
  const deck = roll('entrances')
  const order = Array.from({ length: 8 }, (_, i) => [2 * i, 2 * i + 1])
  for (const pair of order) if (deck.draw(2)) pair.reverse()
  const later: Stop[] = []
  for (let wave = 0; wave < 2; wave++) {
    const pool = order.map((pair) => pair[wave])
    while (pool.length) later.push(reserve[pool.splice(deck.draw(pool.length), 1)[0]])
  }
  const basins = [...allDoors, ...reserve].filter((o) => o.art === 2)
  const foliage = roll('woods')
  const protectedCells = new Set<number>(clearPath)
  for (const o of [...fixed, ...reserve, ...allDoors]) {
    const radius = o.type === 'enemy' ? 3 : 6
    for (let dy = -radius; dy <= radius; dy++)
      for (let dx = -radius; dx <= radius; dx++) protectedCells.add(o.pos + dx + dy * width)
  }
  for (let y = 2; y < height - 2; y++)
    for (let x = 2; x < width - 2; x++) {
      const p = tile(x, y)
      if (water.has(p) || roads.has(p) || protectedCells.has(p)) continue
      const grove = trees.has(p - 1) || trees.has(p - width)
      if (foliage.draw(100) < canopy[p] + (grove ? 15 : 0)) trees.add(p)
    }
  return {
    width,
    height,
    seed: derive(seed, 'landscape'),
    name: 'Eight Regions',
    sites: [...fixed, ...later.slice(0, Math.min(maxExtra, arrivals))].map((s, i) => {
      if (s.type !== 'enemy') return s
      const tier = tiers[i] ?? s.tier,
        kind = encounterKind(tier)
      return { ...s, tier, kind, name: kind }
    }),
    land: new Set<number>(),
    water,
    roads,
    trees,
    atlas: { districts, depth, bridges, basins },
  }
}
// A refill redraws packages at stable sites. Share topology so a long save
// need not generate the same 98,304 tiles and banks for every completion.
let previous: { seed: number; map: MapData } | undefined
export function expandedArea(seed: number, arrivals: number, tiers: EnemyPackage[]): MapData {
  if (previous?.seed !== seed) previous = { seed, map: atlas(seed, maxExtra) }
  const { map } = previous
  const sites = map.sites
    .slice(0, map.sites.length - maxExtra + Math.min(maxExtra, arrivals))
    .map((s, i): Stop => {
      if (s.type !== 'enemy' || !tiers[i]) return s
      const tier = tiers[i],
        kind = encounterKind(tier)
      return { ...s, tier, kind, name: kind }
    })
  return { ...map, sites }
}
export function district(m: MapData, pos: number) {
  return m.atlas ? regions[m.atlas.districts[pos]] : m.name
}
