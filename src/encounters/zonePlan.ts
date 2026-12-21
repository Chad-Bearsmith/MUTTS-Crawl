// The placement stream is independent of encounter generation, dice and exploration order.
import { hazards, hazardRoll } from './zoneHazards.ts'
import { compose } from './zoneVariants.ts'
import type { Condition } from '../rules/conditions.ts'
import type { Build } from '../rules/build.ts'
import type { EnemyPackage } from '../rules/creation.ts'
import { directions } from '../dungeon/layout.ts'
import type { Belfry } from '../dungeon/explore.ts'
import { expedition, specialist } from './generate.ts'
import { encounterKind } from './scaling.ts'
import { sources, outdoors, themes, columns, hazardous, environment, type SourceId } from './zones.ts'

export type Outdoor = keyof typeof outdoors
type Dungeon = keyof typeof themes
export type ZoneMode = 'fixed' | 'varied' | 'hazards'
type Definition = { effects: Condition[]; hazardName?: string }
export type Placement = { id: SourceId | 'clear'; pattern: string } & Partial<Definition>
export type OutdoorPlan = Placement & { place: Outdoor }
type Site = {
  seed: number
  tier: EnemyPackage
  group?: EnemyPackage[]
  rival?: Build
  guardian?: boolean
}
const rates = { world: 15, optional: 25, required: 10 }
const version = '31d.1'
function roll(key: (number | string)[], limit: number) {
  let a = 2166136261
  for (const c of JSON.stringify([version, ...key])) a = Math.imul(a ^ c.charCodeAt(0), 16777619)
  a = Math.imul(a ^ (a >>> 16), 0x7feb352d)
  a = Math.imul(a ^ (a >>> 15), 0x846ca68b)
  return Math.floor((((a ^ (a >>> 16)) >>> 0) / 4294967296) * limit)
}

function family(origin: number, entrance: number, d: Belfry) {
  const place: Dungeon = d.kiln ? 'Sunken Kiln' : 'Flooded Belfry'
  const key = [origin, entrance, d.cycle, place]
  const sets: [string, SourceId[]][] = Object.entries(themes[place])
  const [theme, options] = sets[roll([...key, 'theme'], sets.length)]
  const mild: SourceId[] = options.slice(0, 2)
  const first = mild[roll([...key, 'lead'], 2)]
  const remaining: SourceId[] = options.filter((id) => id !== first)
  const [one, two] = [
    [60, 95],
    [35, 85],
    [20, 70],
  ][d.depth - 1]
  const r = roll([...key, 'size'], 100)
  const size = r < one ? 1 : r < two ? 2 : 3
  const pool = [first]
  while (pool.length < size)
    pool.push(...remaining.splice(roll([...key, 'other', pool.length], remaining.length), 1))
  return { version, origin, entrance, visit: d.cycle, place, theme, mild, pool }
}
export type Family = ReturnType<typeof family>

function safe(pattern: string, bound: number, guardian: boolean) {
  const cells = columns(pattern)
  return (
    5 - bound - cells.length >= (guardian ? 2 : 1) &&
    cells.every((z) => [z - 1, z + 1].some((n) => n >= 1 && n <= 5 && !cells.includes(n)))
  )
}

export function battleZones(plan: Placement, player: Build, drained = false, guardian = false) {
  if (plan.id === 'clear') return {}
  const source = sources[plan.id]
  if (drained && source.wet) return {}
  // A party may have acquired additional Independents since the site was placed.
  // Never reroll the plan or remove the last safe deployment option.
  if (hazardous(source) && !safe(plan.pattern, 1 + player.independent.length, guardian)) return {}
  return environment(plan.id, plan.pattern, plan.effects, plan.hazardName)
}

type Rotation = Map<SourceId, { last: string; counts: Map<string, number> }>
function choose(
  site: Site,
  player: Build,
  location: Outdoor | Family,
  gated = false,
  rotation: Rotation = new Map()
): Placement {
  const { seed, tier, group, guardian = false } = site
  const world = typeof location === 'string'
  const key = world
    ? ['world', seed, location]
    : [location.origin, location.entrance, location.visit, seed, location.place]
  const clear = { id: 'clear', pattern: '' } as const
  if (roll([...key, 'gate'], 100) >= rates[world ? 'world' : guardian ? 'required' : 'optional'])
    return clear
  const pool = world ? outdoors[location] : location.pool
  // Use the fixed roster, including summons and every member of a group.
  // The purchase stream is local. No combat die is spent by this preview.
  const roster = expedition(
    { seed, tier, group, choice: 0, kind: group ? 'Patrol' : encounterKind(tier) },
    player,
    site.rival
  )
  const bodies = roster.enemies.reduce((n, e) => n + 1 + e.build.independent.length, 0)
  const bound = Math.min(5, Math.max(1 + player.independent.length, bodies))
  const eligible: { id: SourceId; layouts: string[] }[] = []
  for (const [i, id] of pool.entries()) {
    if (!world && guardian && !location.mild.includes(id)) continue
    const source = sources[id]
    if (source.wet && gated) continue
    const layouts = source.layouts.filter((p) => !hazardous(source) || safe(p, bound, guardian))
    if (!layouts.length) continue
    eligible.push({ id, layouts })
    if (!world && !i) eligible.push({ id, layouts })
  }
  if (!eligible.length) return clear
  const { id, layouts } = eligible[roll([...key, 'source'], eligible.length)]
  const history = rotation.get(id) ?? { last: '', counts: new Map<string, number>() }
  const usable = layouts.length === 1 ? layouts : layouts.filter((p) => p !== history.last)
  const count = (p: string) => history.counts.get(p) ?? 0
  const least = Math.min(...usable.map(count))
  const ties = usable.filter((p) => count(p) === least)
  const pattern = ties[roll([...key, 'shape', id], ties.length)]
  history.counts.set(pattern, least + 1)
  rotation.set(id, { ...history, last: pattern })
  // Porous Gills amplifies any environmental Bane. Only Basic Foes can gain
  // this solo, single-body alternative, so it cannot increase the bound.
  if (!group && tier === 'Basic Foe' && hazardous(sources[id]))
    site.rival = specialist(seed, tier, player, Number(pattern[0]))
  return { id, pattern }
}

// Keep the 31d placement stream intact, including its weighting, rotations
// and specialist opponents. A new visit or replacement has its own key.
export function variation(id: SourceId, key: (number | string)[]) {
  return compose(id, (slot, size) => roll(['32.1', ...key, id, slot], size))
}

// Bind the form to the same visit or replacement as its effect rolls.
// This never enters the encounter lottery or advances the combat RNG.
export function definition(
  id: SourceId,
  key: (number | string)[],
  mode: ZoneMode
): Definition | undefined {
  if (mode === 'fixed') return
  if (mode === 'hazards' && hazards[id] && roll(['33.1', ...key, id, 'hazard'], 100) < 40)
    return hazardRoll(id, (slot, size) => roll(['33.1', ...key, id, slot], size))
  return { effects: variation(id, key) }
}

export function outdoorPlan(
  site: Site,
  player: Build,
  place: Outdoor,
  mode: ZoneMode = 'hazards'
): OutdoorPlan {
  const plan = choose(site, player, place)
  if (plan.id === 'clear') return { place, ...plan }
  return { place, ...plan, ...definition(plan.id, ['world', site.seed, place], mode) }
}

export function planDungeon(
  d: Belfry,
  origin: number,
  entrance: number,
  player: Build,
  mode: ZoneMode = 'hazards'
) {
  const visit = family(origin, entrance, d)
  d.family = visit
  const definitions = new Map<SourceId, Definition | undefined>()
  for (const id of visit.pool)
    definitions.set(id, definition(id, [origin, entrance, visit.visit, visit.place], mode))
  const rotation: Rotation = new Map()
  for (const map of d.maps) {
    const accessible = new Set([map.start])
    for (const pos of accessible)
      for (const dir of directions) {
        const next = pos + dir
        if (map.ground.has(next) && !map.flood.has(next)) accessible.add(next)
      }
    for (const spawn of map.spawns) {
      const plan = choose(spawn, player, visit, !accessible.has(spawn.pos), rotation)
      spawn.terrain = plan.id === 'clear' ? plan : { ...plan, ...definitions.get(plan.id) }
    }
  }
}
