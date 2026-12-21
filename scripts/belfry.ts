// Test driver. Follow real movement and gate rules, with no saved-state shortcuts.
import { advance, type Journey } from '../src/journey/journey.ts'
import { pick } from './policy.ts'
import { here, occupant, progress, walkable } from '../src/dungeon/explore.ts'
import { directions, path } from '../src/dungeon/layout.ts'
import { route } from '../src/world/region.ts'
import { approach as nativeApproach } from './play-route.ts'
import { area } from '../src/world/travel.ts'
export function visitSite(j: Journey, index: number) {
  if (j.place === 'town') j = advance(j, { type: 'explore' })
  const m = area(j)
  for (const p of route(m, j.world.pos, m.sites[index].pos).slice(0, -1))
    j = advance(j, { type: 'stride', dir: directions.indexOf(p - j.world.pos) })
  return advance(j, { type: 'interact', index })
}
export function enterDungeon(j: Journey, kiln = false) {
  return visitSite(j, kiln ? 3 : 2)
}
export function approach(j: Journey, p: number) {
  const d = j.dungeon!
  if (d.foot !== undefined) {
    const enemy = progress(d).positions.indexOf(p)
    return nativeApproach(
      j,
      enemy >= 0 ? enemy : here(d).sites.findIndex((t) => t.pos === p),
      enemy >= 0
    )
  }
  const steps = path(d.pos, p, (q) => walkable(d, q) && (q === p || occupant(d, q) < 0))
  if (!steps.length && d.pos !== p) throw Error('No path')
  for (const q of steps.slice(0, -1))
    j = advance(j, { type: 'walk', dir: directions.indexOf(q - j.dungeon!.pos) })
  return j
}
export function fightGuardian(j: Journey) {
  while (j.battle!.next.options.length) {
    const b = j.battle!
    if (b.picks.length > 180) throw Error('Guardian turn limit')
    j = advance(j, { type: 'pick', index: b.next.options.indexOf(pick(b)) })
  }
  j = advance(j, { type: 'finish' })
  if (j.offer) j = advance(j, { type: 'reward', accept: false })
  return j
}
export function clearGuard(j: Journey, fight = fightGuardian) {
  const d = j.dungeon!
  const index = here(d).spawns.findIndex((e) => e.guardian)
  const pos = progress(d).positions[index]
  if (!pos) return j
  return fight(advance(approach(j, pos), { type: 'engage', index }))
}
export function clearBelfry(j: Journey, fight = fightGuardian) {
  if (!j.dungeon) j = enterDungeon(j)
  function use(index: number) {
    j = approach(j, here(j.dungeon!).sites[index].pos)
    j = advance(j, { type: 'useSite', index })
  }
  while (!j.dungeon!.complete) {
    const d = j.dungeon!
    const site = (kind: string) => here(d).sites.findIndex((s) => s.kind === kind)
    if (site('key') >= 0) use(site('key'))
    if (d.goal === 'bell' && d.level === d.depth - 1 && !progress(d).drained) use(site('valve'))
    j = clearGuard(j, fight)
    if (!j.dungeon) return j
    use(1)
  }
  use(1)
  return j
}
