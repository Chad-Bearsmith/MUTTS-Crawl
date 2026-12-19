// Exercise the same native routes and commands as a tap on an interactive object.
import { advance, type Journey } from '../src/journey/journey.ts'
import { area } from '../src/world/travel.ts'
import { worldGrid } from '../src/exploration/valley.ts'
import { dungeonGrid, inReach, paths, step } from '../src/exploration/navigation.ts'
export function approach(j: Journey, index: number, enemy = false) {
  const d = j.dungeon
  const g = d ? dungeonGrid(d) : worldGrid(area(j), j.world)
  const o = g.marks.find((a) => a.i === index && (!d || enemy === (a.kind === 'enemy')))
  if (!o) throw Error('No such target')
  const from = (d ?? j.world).foot!
  if (inReach(from, o)) return j
  const { route } = paths(g, from, (p) => inReach(p, o))
  if (!route.length) throw Error('Destination unreachable')
  for (const next of route) {
    const dir = step.indexOf(next - (j.dungeon ?? j.world).foot!)
    j = advance(j, { type: d ? 'walk' : 'stride', dir })
  }
  return j
}
export function visit(j: Journey, index: number) {
  if (j.place === 'town') j = advance(j, { type: 'explore', native: true })
  return advance(approach(j, index), { type: 'interact', index })
}
export function use(j: Journey, index: number) {
  return advance(approach(j, index), { type: 'useSite', index })
}
