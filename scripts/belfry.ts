// Test driver. Follow real movement and gate rules, with no saved-state shortcuts.
import { advance, type Journey } from '../src/journey/journey.ts'
import { here, occupant, walkable } from '../src/dungeon/explore.ts'
import { directions, path } from '../src/dungeon/layout.ts'
export function approach(j: Journey, p: number) {
  const d = j.dungeon!
  const steps = path(d.pos, p, (q) => walkable(d, q) && (q === p || occupant(d, q) < 0))
  if (!steps.length && d.pos !== p) throw Error('No path')
  for (const q of steps.slice(0, -1))
    j = advance(j, { type: 'walk', dir: directions.indexOf(q - j.dungeon!.pos) })
  return j
}
export function clearBelfry(j: Journey) {
  if (!j.dungeon) j = advance(j, { type: 'enter' })
  function use(index: number) {
    j = approach(j, here(j.dungeon!).sites[index].pos)
    j = advance(j, { type: 'useSite', index })
  }
  while (!j.dungeon!.complete) {
    const d = j.dungeon!
    use(2)
    if (d.goal === 'bell' && d.level === d.depth - 1) use(3)
    use(1)
  }
  use(1)
  return j
}
