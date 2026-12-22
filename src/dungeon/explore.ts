import { requiredFights, opponentTier, encounterKind } from '../encounters/scaling.ts'
import { center, dungeonGrid, step, pass, cell, px, py } from '../exploration/navigation.ts'
import {
  at,
  derive,
  design,
  directions,
  distance,
  floor,
  X,
  Y,
  type Level,
  type Spawn,
} from './layout.ts'

type Progress = {
  seen: number[]
  positions: number[]
  cleared: number[]
  taken: number[]
  sold: number[]
  drained: boolean
  key: boolean
  unlocked: boolean
  clock: number
}
export type Belfry = {
  // Frozen on entry. Older visits retain their unscaled trader and loot.
  wealthBP?: number
  traderKit?: import('../journey/equipment.ts').Outfit
  // Overworld earnings bank on a safe town return even after retreat.
  outsideEarnings?: number
  family?: import('../encounters/zonePlan.ts').Family
  foot?: number
  kiln?: boolean
  moon: boolean
  cycle: number
  scenes: number
  depth: number
  goal: 'seal' | 'relic' | 'bell'
  maps: Level[]
  floors: Progress[]
  level: number
  pos: number
  facing: number
  complete: boolean
  opponent?: number
}
export function discover(
  seed: number,
  cycle: number,
  moon = false,
  ceiling = 100,
  layout: import('./layout.ts').Layout = 'classic'
): Belfry {
  const { root, depth, goal } = design(moon ? derive(seed, 'moonlit') : seed, cycle)
  const maps = Array.from({ length: depth }, (_, i) =>
    floor(root, i, i === depth - 1 ? goal : undefined, layout)
  )
  const mandatory = requiredFights(root, depth, ceiling)
  for (const [level, map] of maps.entries()) {
    // Reserve the last spawn by the stair or objective, like the seal.
    // No new blocking cells in corridors, no change to map or loot streams.
    if (level >= depth - mandatory) {
      const guard = map.spawns.at(-1)!
      guard.guardian = true
      guard.mood = 'Stationary'
      guard.home = map.end
      guard.pos = map.end + at(2, 1)
      guard.seed = derive(map.seed, 'enemy/' + map.end)
    }
    for (const e of map.spawns) {
      e.tier = opponentTier(
        e.seed,
        ceiling,
        !e.guardian ? 'ordinary' : level === depth - 1 ? 'final' : 'guard',
        // Three required fights spread the pressure over three floors.
        // At 175 BP the stairs lead from a Basic Foe to a Basic Elite.
        mandatory === 3 ? depth - level : 1
      )
      e.kind = encounterKind(e.tier)
    }
  }
  const floors = maps.map((m) => ({
    seen: [],
    positions: m.spawns.map((e) => e.pos),
    cleared: [],
    taken: [],
    sold: [],
    drained: false,
    key: false,
    unlocked: false,
    clock: 0,
  }))
  const d: Belfry = {
    moon,
    cycle,
    scenes: 0,
    depth,
    goal,
    maps,
    floors,
    level: 0,
    pos: maps[0].start + directions[2],
    facing: 2,
    complete: false,
  }
  reveal(d)
  return d
}
export const here = (d: Belfry) => d.maps[d.level]
export const progress = (d: Belfry) => d.floors[d.level]
export function change(d: Belfry) {
  const floors = d.floors.slice()
  const f = progress(d)
  floors[d.level] = { ...f, positions: f.positions.slice() }
  return { ...d, floors }
}
export function room(d: Belfry, p = d.pos) {
  return here(d).rooms.find(
    (r) => Math.abs(X(r.center) - X(p)) <= 7 && Math.abs(Y(r.center) - Y(p)) <= 5
  )
}
export function reveal(d: Belfry) {
  const f = progress(d),
    r = room(d)
  // Explore an entire chamber on entry and look a short way down passages.
  const cells = new Set(f.seen)
  const radius = r ? 9 : 4,
    center = r?.center ?? d.pos
  for (let y = -(radius - 2); y <= radius - 2; y++)
    for (let x = -radius; x <= radius; x++) {
      const p = center + at(x, y)
      if (here(d).ground.has(p)) cells.add(p)
    }
  f.seen = Array.from(cells)
}
export function walkable(d: Belfry, p: number) {
  const m = here(d)
  return m.ground.has(p) && (!m.flood.has(p) || progress(d).drained)
}
export function occupant(d: Belfry, p: number) {
  return progress(d).positions.indexOf(p)
}
export function move(d: Belfry, dir: number) {
  if (!Number.isInteger(dir) || dir < 0 || dir > 3) throw Error('Unknown direction')
  if (d.foot !== undefined) {
    const next = d.foot + step[dir]
    if (!pass(dungeonGrid(d), next)) throw Error('Blocked passage')
    d.foot = next
    d.facing = dir
    if (cell(next) !== d.pos) {
      d.pos = cell(next)
      reveal(d)
    }
    return
  }
  const p = d.pos + directions[dir]
  if (!walkable(d, p) || occupant(d, p) >= 0) throw Error('Blocked passage')
  d.pos = p
  d.facing = dir
  reveal(d)
}
// Roaming is local to a room. Keep all interactable cells and stairs free.
export function tick(d: Belfry) {
  const f = progress(d),
    m = here(d)
  f.clock++
  m.spawns.forEach(({ home, mood, seed }, i) => {
    const p = f.positions[i]
    if (!p || mood === 'Stationary') return
    const steps = directions
      .map((n) => n + p)
      .filter(
        (q) =>
          walkable(d, q) &&
          occupant(d, q) < 0 &&
          q !== d.pos &&
          (d.foot === undefined ||
            Math.abs(px(center(q)) - px(d.foot)) > 34 ||
            Math.abs(py(center(q)) - py(d.foot)) > 20) &&
          Math.abs(X(q) - X(home)) <= 4 &&
          Math.abs(Y(q) - Y(home)) <= 3 &&
          !m.sites.some(
            (t) =>
              t.pos === q ||
              (d.foot !== undefined &&
                ['exit', 'up', 'down', 'seal', 'bell', 'relic'].includes(t.kind) &&
                Math.abs(q - t.pos) === 1)
          )
      )
    const dist = distance(p, d.pos)
    if (steps.length === 0) return
    let next: number | undefined
    if (mood === 'Aggressive' && dist <= 7) next = steps.find((q) => distance(q, d.pos) < dist)
    else if (mood === 'Timid' && dist <= 4) next = steps.find((q) => distance(q, d.pos) > dist)
    else if (mood === 'Patrolling') {
      const goal = home + at(Math.floor(f.clock / 6) % 2 ? 3 : -3, 1)
      next = steps.find((q) => distance(q, goal) < distance(p, goal))
    } else next = steps[derive(seed, String(f.clock)) % steps.length]
    if (next !== undefined) f.positions[i] = next
  })
}
export function mist(d: Belfry, enemy: Spawn) {
  return d.family || progress(d).drained ? undefined : 1 + (derive(enemy.seed, 'mist') % 5)
}
export function gate(d: Belfry) {
  const f = progress(d)
  if (f.unlocked) return ''
  if (!f.key && here(d).sites.some((s) => s.kind === 'key')) return 'Find the brass key on this floor.'
  if (d.level === d.depth - 1) {
    if (d.goal === 'bell' && !f.drained) return 'Drain the water with the wheel before ringing the bell.'
  }
  if (here(d).spawns.some((e, i) => e.guardian && f.positions[i])) return 'Defeat the guardian first.'
  return ''
}
export function travel(d: Belfry, forward: boolean) {
  const next = d.level + (forward ? 1 : -1)
  if (!d.maps[next]) throw Error('No stairs')
  d.level = next
  d.floors[next] = { ...progress(d) }
  d.pos = (forward ? here(d).start : here(d).end) + directions[2]
  if (d.foot !== undefined) d.foot = center(d.pos)
  reveal(d)
}
export const siteLabels = {
  exit: 'Town Exit',
  up: 'Stairs Up',
  down: 'Locked Stair',
  key: 'Brass Key',
  valve: 'Sluice Wheel',
  secret: 'Cracked Stone',
  merchant: 'Ferry Trader',
  chest: 'Treasure Chest',
  bell: 'Toll the Bell',
  relic: 'Recover the Relic',
  seal: 'Break the Seal',
}
export const mission = {
  bell: 'Drain the last floor and ring its bell.',
  relic: 'Retrieve the relic on the last floor.',
  seal: 'Break the seal on the last floor.',
}
export function label(d: Belfry, i: number) {
  const site = here(d).sites[i],
    f = progress(d)
  if (f.taken.includes(site.pos)) return 'Empty'
  if (site.kind === 'down' && f.unlocked) return 'Stairs Down'
  if (site.kind === 'valve' && f.drained) return 'Drained'
  if (d.complete && site.pos === here(d).end && d.level === d.depth - 1) return 'Town Lift'
  return siteLabels[site.kind]
}
