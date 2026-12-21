import { derive, type Level } from '../dungeon/layout.ts'
import { stream } from '../rules/construction.ts'
import { townCount } from '../world/scale.ts'
import type { Town } from '../world/region.ts'

// Keep the original file keys for the Source Grid and Direct Sheet D.
// P17–64 are the six 04d sheets. P65–72 are the approved town studies.
export const models = Object.freeze([
  'Rowan',
  ...Array.from({ length: 7 }, (_, i) => 'design-0' + (i + 2)),
  ...Array.from({ length: 8 }, (_, i) => 'D0' + (i + 1)),
  ...Array.from({ length: 48 }, (_, i) => 'P' + (i + 17)),
  'P65',
  'P66',
  'P67',
  'P68',
  'P69',
  'P70',
  'P71',
  'P72',
])

// Cast in a fixed order before visiting any location. Only this local pool
// changes. A draw never consumes a map, merchandise or combat roll.
function casting(exclude: string[]) {
  const pool = models.filter((key) => !exclude.includes(key))
  return (seed: number, role: string) => {
    if (!pool.length) throw Error('No available character for ' + role)
    const rng = stream(derive(seed, 'characters/1/' + role))
    return pool.splice(rng.draw(pool.length), 1)[0]
  }
}

export function townResidents(seed: number, player: string, regional = false) {
  const pick = casting([player])
  const town = (id: Town) =>
    Object.freeze({
      market: pick(seed, id + '/market'),
      fusion: pick(seed, id + '/fusion'),
      flaws: pick(seed, id + '/flaws'),
    })
  return Object.freeze(Array.from({ length: regional ? townCount : 2 }, (_, i) => town(i)))
}

export function castTraders(maps: Level[], player: string, towns: ReturnType<typeof townResidents>) {
  const pick = casting([player, ...towns.flatMap((town) => Object.values(town))])
  for (const map of maps)
    for (const site of map.sites) if (site.kind === 'merchant') site.model = pick(site.seed, 'trader')
}
