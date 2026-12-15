import { derive, directions } from '../dungeon/layout.ts'
import { visit } from '../dungeon/expedition.ts'
import { startContract } from '../encounters/run.ts'
import type { Journey } from '../journey/journey.ts'
import { valley, village, near, townName, type MapData } from './region.ts'
import { validStyle, type Style } from './style.ts'

export type TravelAct =
  | { type: 'explore' | 'village' | 'plaza' }
  | { type: 'stride'; dir: number; count?: number }
  | { type: 'interact'; index: number; boss?: boolean; moon?: boolean }
  | { type: 'dress'; style: Style }
const cache = new Map<string, MapData>()
export function area(j: Journey) {
  const key = j.seed + '/' + (j.place === 'world' ? 'valley' : j.world.town)
  if (!cache.has(key)) {
    if (cache.size >= 6) cache.clear()
    cache.set(key, j.place === 'world' ? valley(j.seed) : village(j.seed, j.world.town))
  }
  return cache.get(key)!
}
export function challenge(j: Journey, i: number) {
  const s = area(j).sites[i]
  if (s.type !== 'enemy') throw Error('Unknown Enemy')
  const run = startContract(
    { seed: derive(j.seed, 'trail/' + i), choice: j.choice, kind: s.kind },
    j.party,
    j.looks
  )
  run.stage = s.stage
  return run
}
export function travel(j: Journey, a: TravelAct) {
  if (j.place !== 'town' && j.place !== 'world') throw Error('Return to town first')
  const w = (j.world = { ...j.world })
  if (a.type === 'dress') {
    if (j.place !== 'town' || !validStyle(a.style)) throw Error('Choose a valid appearance in town')
    j.looks = { ...j.looks, player: { ...j.looks.player, style: { ...a.style } } }
    j.message = 'Appearance saved.'
    return
  }
  const m = area(j)
  if (a.type === 'explore' || a.type === 'village' || a.type === 'plaza') {
    if (j.place !== 'town') throw Error('Return to town first')
    if (a.type === 'explore' && j.party.field[0].defeated) throw Error('Rest before departing')
    w.local = a.type === 'village'
    if (a.type === 'explore') j.place = 'world'
    w.pos = area(j).sites[a.type === 'explore' ? w.town : 0].pos + (a.type === 'explore' ? 80 : -80)
    w.facing = 0
    j.message =
      a.type === 'plaza'
        ? 'Welcome to ' + townName(j.seed, w.town) + '.'
        : 'Tap a destination or open the map.'
    return
  }
  if (j.place === 'town' && !w.local) throw Error('Open the map first')
  if (a.type === 'stride') {
    const n = a.count ?? 1
    if (!Number.isInteger(a.dir) || !directions[a.dir] || !Number.isInteger(n) || n < 1 || n > 80)
      throw Error('Invalid step')
    for (let k = 0; k < n; k++) {
      const p = w.pos + directions[a.dir]
      if (!m.land.has(p)) throw Error('Path blocked')
      w.pos = p
    }
    w.facing = a.dir
    j.message = ''
    return
  }
  if (a.type !== 'interact' || !Number.isSafeInteger(a.index) || a.index < 0 || near(w, m) !== a.index)
    throw Error('Move closer')
  const s = m.sites[a.index]
  switch (s.type) {
    case 'town':
      w.town = s.id
      w.local = true
      j.place = 'town'
      w.pos = area(j).sites[0].pos - 80
      w.facing = 0
      j.message = 'Welcome to ' + s.name + ' · ' + j.earnings + '¤ secured.'
      j.streak = j.earnings = 0
      return
    case 'gate':
      return travel(j, { type: 'explore' })
    case 'resident':
      throw Error('Choose a town service')
    case 'vista':
      if (!w.found.includes(s.id)) w.found = [...w.found, s.id]
      j.message = 'Recorded · ' + s.name
      return
    case 'enemy':
      j.battle = challenge(j, a.index)
      w.fighting = a.index
      j.attempts++
      return
    case 'dungeon':
      j.place = 'town'
      return visit(j, { type: 'enter', kiln: s.kiln, boss: a.boss, moon: a.moon })
  }
}
