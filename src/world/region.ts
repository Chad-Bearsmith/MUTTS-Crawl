// The geography owns the routes. Painting and combat never draw from its stream.
import { at, derive, directions, X, Y, distance, path } from '../dungeon/layout.ts'
import { stream } from '../rules/construction.ts'
import { placeName } from '../settingNames.ts'
import type { Kind } from '../encounters/generate.ts'
import type { Region } from '../bellwater.ts'

export type Town = 0 | 1
export type Service = 'Market' | 'Rest' | 'Fusion' | 'Appearance'
type Stop = { pos: number; name: string; story: string } & (
  | { type: 'town'; id: Town }
  | { type: 'dungeon'; kiln: boolean }
  | { type: 'vista'; id: number }
  | { type: 'enemy'; kind: Kind; stage: Region }
  | { type: 'resident'; id: number; service: Service }
  | { type: 'gate' }
)
export type MapData = {
  width: number
  height: number
  seed: number
  name: string
  sites: Stop[]
  land: Set<number>
  roads: Set<number>
  water: Set<number>
  trees: Set<number>
  houses: number[]
}
export const hillName = (seed: number) =>
  placeName(seed, 'mill town', 'grassland', {
    motifs: ['Amber', 'Gold', 'Clover', 'Sun', 'Honey'],
    features: ['field', 'hill', 'vale'],
  })
export const townName = (seed: number, i: Town) => (i ? hillName(seed) : 'Bellwater')
export const townSeed = (seed: number, i: Town) => (i ? derive(seed, 'mill market') : seed)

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
    houses: [],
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
export function valley(seed: number) {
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
    m.sites.push({ type: 'vista', id, pos, name: sights[id][0], story: sights[id][1] })
  })
  const kinds: Kind[] = ['Skirmish', 'Watch', 'Beacon', 'Elite']
  const stages: Region[] = ['bellwater', 'causeway', 'meadow', 'forge']
  ;[at(left + 3, south - 1), at(23, north + 2), at(38, north - 2), at(right + 3, south + 2)].forEach(
    (pos, i) => {
      road(m, pos, [sw, nw, ne, se][i])
      const kind = kinds.splice(r.draw(kinds.length), 1)[0]
      m.sites.push({
        type: 'enemy',
        kind,
        stage: stages[i],
        pos,
        name: kind,
        story: 'Inspect this Enemy before choosing to fight.',
      })
    }
  )
  return plant(m)
}
const locals = [
  ['Mira', 'The river brings us good timber. For glass, try the market across the river.'],
  ['Fen', 'Sleep as long as you like. For the Belfry, head north from town.'],
  ['Brin', 'I can join two Skills. Take care which one you give up.'],
  ['Pella', 'Even a red scarf can feel new with a little indigo.'],
  ['Oren', 'Our crooks are fired in the Sunken Kiln. The way in lies south of town.'],
  ['Juniper', 'The mill keeps odd hours. I keep the beds ready.'],
  ['Clove', 'You can fuse Skills here too. The smith in Bellwater taught me.'],
  ['Nessa', 'I dye cloth with fruit from Moon Orchard. You’ll find it on the southwest bank.'],
]
export function village(seed: number, id: Town) {
  const m = grid(derive(seed, 'town' + id), townName(seed, id), 27, 19)
  const gate = at(13, 16)
  m.sites.push({ type: 'gate', pos: gate, name: 'Town Gate', story: 'Windmill Hills' })
  road(m, gate, at(13, 3))
  for (const y of id ? [7, 14] : [6, 13]) {
    road(m, at(3, y), at(23, y))
    for (const x of id ? (y === 7 ? [5, 18] : [8, 21]) : [6, 20]) {
      const i = m.houses.length,
        person = id * 4 + i,
        pos = at(x, y)
      m.houses.push(pos - 160)
      for (let dx = -2; dx <= 2; dx++) for (let dy = -4; dy <= -2; dy++) m.land.delete(pos + at(dx, dy))
      const [name, story] = locals[person]
      m.sites.push({
        type: 'resident',
        pos,
        id: person,
        service: (['Market', 'Rest', 'Fusion', 'Appearance'] as const)[i],
        name,
        story,
      })
    }
  }
  for (let y = 0; y < m.height; y++) for (const x of id ? [0, 1] : [25, 26]) m.water.add(at(x, y))
  return plant(m)
}
export type World = {
  town: Town
  local: boolean
  pos: number
  facing: number
  cleared: number[]
  found: number[]
  fighting?: number
}
export const home = (): World => ({
  town: 0,
  local: false,
  pos: at(13, 15),
  facing: 0,
  cleared: [],
  found: [],
})
export const available = (w: World, m: MapData, i: number) =>
  !!m.sites[i] && (m.sites[i].type !== 'enemy' || !w.cleared.includes(i))
export function near(w: World, m: MapData) {
  return m.sites.findIndex((s, i) => available(w, m, i) && distance(s.pos, w.pos) <= 1)
}
export const route = (m: MapData, from: number, to: number) => path(from, to, (p) => m.land.has(p))
