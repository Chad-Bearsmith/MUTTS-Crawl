import { arrivalsFor, tile, tx, ty } from './scale.ts'
import { district, expandedArea } from './atlas.ts'
import { step, px, py, cell, pass, inReach } from '../exploration/navigation.ts'
import { departure, worldGrid } from '../exploration/valley.ts'
import { derive, directions, distance } from '../dungeon/layout.ts'
import { visit } from '../dungeon/expedition.ts'
import { battleZones } from '../encounters/zonePlan.ts'
import { startContract } from '../encounters/run.ts'
import type { Journey } from '../journey/journey.ts'
import { valley, near, trailSeed, type MapData } from './region.ts'
export type TravelAct =
  | { type: 'explore'; native?: true }
  | { type: 'stride'; dir: number; count?: number }
  | { type: 'interact'; index: number }
const cache = new Map<string, MapData>()
export function area(j: Journey) {
  const { tiers, completions, regional } = j.world
  const arrivals = regional ? arrivalsFor(completions) : Math.min(2, arrivalsFor(completions))
  const key = [regional, j.seed, arrivals, ...tiers].join('/')
  if (!cache.has(key)) {
    // Keep only one large collision grid resident, even after loading valley saves.
    if (regional || cache.size >= 6) cache.clear()
    cache.set(key, (regional ? expandedArea : valley)(j.seed, arrivals, tiers))
  }
  return cache.get(key)!
}
// The overworld position stays at the entrance throughout a dungeon visit.
// Use four-way map distance, keeping the last town on a tie.
export function nearestTown(j: Journey) {
  const { sites } = area(j)
  const { pos, town } = j.world
  const length = j.world.regional
    ? (a: number, b: number) => Math.abs(tx(a) - tx(b)) + Math.abs(ty(a) - ty(b))
    : distance
  let nearest = town
  for (const site of sites)
    if (site.type === 'town' && length(pos, site.pos) < length(pos, sites[nearest].pos))
      nearest = site.id
  return nearest
}
export function challenge(j: Journey, i: number) {
  const s = area(j).sites[i]
  if (s?.type !== 'enemy') throw Error('Unknown Enemy')
  const plan = j.world.terrain?.[i]
  const run = startContract(
    {
      seed: trailSeed(j.seed, i, j.world.epochs[i]),
      choice: j.choice,
      legacy: j.legacy,
      kind: j.world.groups[i] ? 'Patrol' : s.kind,
      group: j.world.groups[i],
      tier: s.tier,
    },
    j.party,
    j.looks,
    undefined,
    j.world.rivals[i],
    plan && battleZones(plan, j.party.build)
  )
  run.stage = s.stage
  return run
}
export function travel(j: Journey, a: TravelAct, priorPower = false, scaled = true) {
  if (j.place !== 'town' && j.place !== 'world') throw Error('Return to town first')
  const w = (j.world = { ...j.world })
  const m = area(j)
  if (a.type === 'explore') {
    if (j.place !== 'town' || j.party.field[0].defeated) throw Error('Rest before departing')
    j.place = 'world'
    if (w.regional && !a.native) throw Error('Expected native travel')
    if (a.native) {
      w.foot = departure(m, w)
      w.pos = w.regional ? tile(px(w.foot) >> 6, py(w.foot) >> 6) : cell(w.foot)
    } else {
      w.pos = m.sites[w.town].pos + 80
      delete w.foot
    }
    w.facing = 0
    j.message = 'Exploring ' + district(m, w.pos) + '.'
    return
  }
  if (j.place !== 'world') throw Error('Leave town first')
  if (a.type === 'stride') {
    const n = a.count ?? 1
    if (!Number.isInteger(a.dir) || !directions[a.dir] || !Number.isInteger(n) || n < 1 || n > 80)
      throw Error('Invalid step')
    for (let k = 0; k < n; k++) {
      if (w.foot !== undefined) {
        const next = w.foot + step[a.dir]
        if (!pass(worldGrid(m, w), next)) throw Error('Path blocked')
        w.foot = next
        w.pos = w.regional ? tile(px(next) >> 6, py(next) >> 6) : cell(next)
        continue
      }
      const p = w.pos + directions[a.dir]
      if (!m.land.has(p)) throw Error('Path blocked')
      w.pos = p
    }
    w.facing = a.dir
    j.message = ''
    return
  }
  if (
    a.type !== 'interact' ||
    !Number.isSafeInteger(a.index) ||
    a.index < 0 ||
    (w.foot === undefined
      ? near(w, m) !== a.index
      : !worldGrid(m, w).marks.some((o) => o.i === a.index && inReach(w.foot!, o)))
  )
    throw Error('Move closer')
  const s = m.sites[a.index]
  switch (s.type) {
    case 'town':
      w.town = s.id
      j.place = 'town'
      w.facing = 0
      j.message = 'Welcome to ' + s.name + ' · ' + j.earnings + '¤ secured.'
      j.streak = j.earnings = 0
      return
    case 'vista':
      j.message = s.story
      return 'story' as const
    case 'enemy':
      j.battle = challenge(j, a.index)
      w.fighting = a.index
      return
    case 'dungeon':
      if ('boss' in a || 'moon' in a || 'kiln' in a) throw Error('Invalid dungeon options')
      return visit(j, { type: 'enter', kiln: s.kiln, entrance: a.index }, false, priorPower, scaled)
  }
}
