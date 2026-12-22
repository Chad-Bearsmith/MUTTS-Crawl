import { outdoorPlan, type ZoneMode, type OutdoorPlan, type Outdoor } from '../encounters/zonePlan.ts'
import { tx, ty, arrivalsFor } from './scale.ts'
import { expandedArea, atlasTown, type Geography } from './atlas.ts'
// The geography owns the routes. Painting and combat never draw from its stream.
import { at, derive, directions, X, Y, distance, path } from '../dungeon/layout.ts'
import { stream } from '../rules/construction.ts'
import { placeName } from '../settingNames.ts'
import type { EnemyPackage } from '../rules/creation.ts'
import type { Build } from '../rules/build.ts'
import { worldGroup } from '../encounters/groups.ts'
import { opponentTier, powerBand, powerValue, encounterKind } from '../encounters/scaling.ts'
import { specialist, type SoloKind } from '../encounters/generate.ts'
import type { Region } from '../bellwater.ts'

export type Town = number
export type Stop = { art?: number; pos: number; name: string; story: string } & (
  | { type: 'town'; id: Town }
  | { type: 'dungeon'; kiln: boolean }
  | { type: 'vista' }
  | { type: 'enemy'; kind: SoloKind; tier: EnemyPackage; stage: Region }
)
export type MapData = {
  atlas?: Geography
  width: number
  height: number
  seed: number
  name: string
  sites: Stop[]
  land: Set<number>
  roads: Set<number>
  water: Set<number>
  trees: Set<number>
}
export const hillName = (seed: number) =>
  placeName(seed, 'mill town', 'grassland', {
    motifs: ['Amber', 'Gold', 'Clover', 'Sun', 'Honey'],
    features: ['field', 'hill', 'vale'],
  })
export const townName = (seed: number, i: Town, regional = false) =>
  regional ? atlasTown(i) : i ? hillName(seed) : 'Bellwater'
export const townSeed = (seed: number, i: Town, regional = false) =>
  regional ? derive(seed, 'market/' + i) : i ? derive(seed, 'mill market') : seed

function grid(seed: number, name: string, width: number, height: number): MapData {
  const land = new Set<number>()
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) land.add(at(x, y))
  return {
    seed,
    width,
    height,
    name,
    land,
    sites: [],
    roads: new Set(),
    water: new Set(),
    trees: new Set(),
  }
}
function road(m: MapData, a: number, b: number) {
  const step = X(a) < X(b) ? 1 : -1
  for (; X(a) !== X(b); a += step) m.roads.add(a)
  const vertical = Y(a) < Y(b) ? 80 : -80
  for (; a !== b; a += vertical) m.roads.add(a)
  m.roads.add(b)
}
function plant(m: MapData) {
  const r = stream(derive(m.seed, 'woods'))
  const close = new Set(m.sites.flatMap((s) => [s.pos, ...directions.map((v) => s.pos + v)]))
  const candidates = new Set<number>()
  for (const p of m.land) {
    if (m.water.has(p) && !m.roads.has(p)) {
      m.land.delete(p)
      continue
    }
    if (m.roads.has(p) || close.has(p)) continue
    if (!r.draw(11) || (directions.some((d) => candidates.has(p + d)) && !r.draw(3))) candidates.add(p)
  }
  for (const p of candidates) {
    m.trees.add(p)
    m.land.delete(p)
  }
  // Eliminate isolated pockets of walkable terrain.
  const reach = new Set([m.sites[0].pos])
  for (const p of reach) for (const d of directions) if (m.land.has(p + d)) reach.add(p + d)
  for (const p of m.land)
    if (!reach.has(p)) {
      m.land.delete(p)
      m.trees.add(p)
    }
  return m
}
export function valley(seed: number, arrivals = 0, tiers: EnemyPackage[] = []) {
  const m = grid(derive(seed, 'valley'), 'Windmill Hills', 60, 38)
  const r = stream(m.seed)
  let center = 30
  for (let y = 0; y < m.height; y++) {
    center = Math.max(28, Math.min(32, center + r.draw(3) - 1))
    for (let x = center - 2; x <= center + 2; x++) m.water.add(at(x, y))
  }
  const left = 9 + r.draw(5),
    right = 46 + r.draw(5),
    north = 9 + r.draw(4),
    south = 25 + r.draw(4)
  const a = at(left, 19 + r.draw(4)),
    b = at(right, 15 + r.draw(5))
  const nw = at(left, north),
    ne = at(right, north),
    sw = at(left, south),
    se = at(right, south)
  road(m, nw, ne)
  road(m, sw, se)
  road(m, nw, sw)
  road(m, ne, se)
  const tower = at(left + 4 + r.draw(5), 4),
    kiln = at(right - 5 - r.draw(4), 32)
  road(m, nw, tower)
  road(m, se, kiln)
  m.sites.push(
    {
      type: 'town',
      id: 0,
      pos: a,
      name: 'Bellwater',
      story: 'The ferry whistles twice. Lamps on the west bank answer in kind.',
    },
    {
      type: 'town',
      id: 1,
      pos: b,
      name: hillName(seed),
      story: 'The mill grinds barley by day and glass for the kiln by night.',
    },
    {
      type: 'dungeon',
      pos: tower,
      kiln: false,
      name: 'Flooded Belfry',
      story: 'From beneath the water, a bronze bell calls the hour.',
    },
    {
      type: 'dungeon',
      pos: kiln,
      kiln: true,
      name: 'Sunken Kiln',
      story: 'Quenching channels feed a furnace that has burned since the river changed course.',
    }
  )
  const sights = [
    [
      'Moon Orchard',
      'Silver fruit falls upward here. The pickers leave their baskets tangled in the branches.',
    ],
    [
      'Lantern Weir',
      'Every new keeper hangs a lantern here. Watch for the high water mark on the posts.',
    ],
    ['Westwind Mill', 'A sparrow sets the sails by tugging a silver thread. The miller pays in grain.'],
    [
      'Glassmakers’ Arch',
      'The red glow comes from the flooded works. Follow the south road to the kiln.',
    ],
  ]
  const spurs = [at(left - 5, 30), at(22, 17), at(right + 5, 6), at(37, 21)]
  spurs.forEach((pos, id) => {
    road(m, [sw, a, ne, b][id], pos)
    m.sites.push({ type: 'vista', pos, name: sights[id][0], story: sights[id][1] })
  })
  const stages: Region[] = ['bellwater', 'causeway', 'meadow', 'forge']
  ;[at(left + 3, south - 1), at(23, north + 2), at(38, north - 2), at(right + 3, south + 2)].forEach(
    (pos, i) => {
      road(m, pos, [sw, nw, ne, se][i])
      const tier = tiers[m.sites.length] ?? 'Basic Foe'
      const kind = encounterKind(tier)
      m.sites.push({
        type: 'enemy',
        tier,
        kind,
        stage: stages[i],
        pos,
        name: kind,
        story: 'Inspect this Enemy before choosing to fight.',
      })
    }
  )
  // Additional entrances open on the dry eastern plain. Preserve the
  // original geography and its random stream, even after many clears.
  plant(m)
  // Reserve separation from the kiln in the south and the arch above it.
  // The fronts lie just north of their spurs, never on the ring road.
  const annexes = [at(right - 7, 16), at(right + 3, 34)]
  for (const [i, pos] of annexes.slice(0, arrivals).entries()) {
    m.sites.push({
      type: 'dungeon',
      kiln: true,
      pos,
      name: i ? 'South Kiln' : 'East Kiln',
      story: 'Another entrance to the flooded works.',
    })
    road(m, pos, i ? se : at(right, 16))
    for (const p of m.roads)
      if (!m.water.has(p)) {
        m.land.add(p)
        m.trees.delete(p)
      }
  }
  return m
}
// Derive the exact field at site creation. Visiting another town or adding
// a dungeon entrance cannot repaint a surviving encounter.
function battlefield(map: MapData, site: Extract<Stop, { type: 'enemy' }>): Outdoor {
  if (site.stage === 'causeway')
    return map.sites.some(
      (s) =>
        s.art === 5 && Math.abs(ty(s.pos) - ty(site.pos)) <= 6 && Math.abs(tx(s.pos) - tx(site.pos)) < 14
    )
      ? 'Autumn Weir'
      : 'Ferry Crossing'
  if (site.stage === 'forge') return 'Ember Foundry'
  return site.stage === 'bellwater' ? 'Riverside Plaza' : 'Windmill Hills'
}

export type World = {
  revisedDungeons?: boolean
  zoneVariants?: ZoneMode
  terrain?: (OutdoorPlan | undefined)[]
  regional?: boolean
  foot?: number
  completions: number
  epochs: number[]
  tiers: EnemyPackage[]
  groups: (EnemyPackage[] | undefined)[]
  rivals: (Build | undefined)[]
  town: Town
  pos: number
  facing: number
  cleared: number[]
  fighting?: number
}
export function home(initial?: {
  seed: number
  build: Build
  original?: boolean
  regional?: boolean
  revisedDungeons?: boolean
  zoneVariants?: ZoneMode
}): World {
  const map = initial && (initial.regional ? expandedArea(initial.seed, 0, []) : valley(initial.seed))
  const terrain: (OutdoorPlan | undefined)[] | undefined = initial?.zoneVariants ? [] : undefined
  return {
    terrain,
    revisedDungeons: initial?.revisedDungeons,
    zoneVariants: initial?.zoneVariants,
    regional: initial?.regional,
    tiers: [],
    groups: [],
    rivals:
      initial && map
        ? map.sites.map((site, i) => {
            if (site.type !== 'enemy') return
            const seed = trailSeed(initial.seed, i)
            const rival = specialist(seed, site.tier, initial.build, undefined, initial.original)
            const encounter = { seed, tier: site.tier, rival }
            if (terrain)
              terrain[i] = outdoorPlan(
                encounter,
                initial.build,
                battlefield(map, site),
                initial.zoneVariants
              )
            return encounter.rival
          })
        : [],
    town: 0,
    completions: 0,
    epochs: [],
    pos: map?.atlas ? map.sites[0].pos : at(13, 15),
    facing: 0,
    cleared: [],
  }
}
export const available = (w: World, m: MapData, i: number) =>
  !!m.sites[i] && (m.sites[i].type !== 'enemy' || !w.cleared.includes(i))
export function near(w: World, m: MapData) {
  return m.sites.findIndex((s, i) => available(w, m, i) && distance(s.pos, w.pos) <= 1)
}
export const route = (m: MapData, from: number, to: number) => path(from, to, (p) => m.land.has(p))

// Refill only cleared sites. Keep the selected package even when the party
// later trains, sells equipment, or returns from another Expedition.
export function repopulate(
  w: World,
  seed: number,
  build: Build,
  original = false,
  priorPower = false
): World {
  const completions = w.completions + 1,
    epochs = w.epochs.slice()
  const next = {
    ...w,
    completions,
    epochs,
    tiers: w.tiers.slice(),
    terrain: w.terrain?.slice(),
    groups: w.groups.slice(),
    rivals: w.rivals.slice(),
    cleared: [],
  }
  const ceiling = powerBand(build, priorPower)
  const map =
    w.terrain && w.cleared.length ? expandedArea(seed, arrivalsFor(completions), w.tiers) : undefined
  for (const i of w.cleared) {
    epochs[i] = completions
    const draw = trailSeed(seed, i, completions)
    next.tiers[i] = opponentTier(draw, ceiling)
    next.rivals[i] = specialist(draw, next.tiers[i], build, undefined, original)
    if (!original)
      next.groups[i] = worldGroup(
        { seed: draw, tier: next.tiers[i], rival: next.rivals[i] },
        powerValue(build, priorPower)
      )
    if (next.terrain && map) {
      const site = map.sites[i]
      if (site.type !== 'enemy') throw Error('Missing Enemy site')
      const encounter = { seed: draw, tier: next.tiers[i], group: next.groups[i], rival: next.rivals[i] }
      next.terrain[i] = outdoorPlan(encounter, build, battlefield(map, site), w.zoneVariants)
      next.rivals[i] = encounter.rival
    }
  }
  return next
}
export function trailSeed(seed: number, i: number, epoch?: number) {
  return derive(seed, 'trail/' + i + (epoch ? '/clear/' + epoch : ''))
}
