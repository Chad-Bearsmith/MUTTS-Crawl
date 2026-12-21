// A real command history. Loot and sell equipment before buying the
// four-charge tool, then deploy at an untouched Ember Foundry site.
import {
  advance,
  journey,
  currentGenerator,
  hazardGenerator,
  variedZoneGenerator,
  fixedZoneGenerator,
} from '../../src/journey/journey.ts'
import { use, visit } from '../play-route.ts'

export function earnedRemoval(
  generator:
    | typeof currentGenerator
    | typeof hazardGenerator
    | typeof variedZoneGenerator
    | typeof fixedZoneGenerator = currentGenerator
) {
  let j = journey(11, 0, undefined, undefined, generator)
  for (let n = 0; j.party.wealth < 200 && n < 6; n++) {
    j = visit(j, 16)
    const sites = j.dungeon!.maps[0].sites
    for (const kind of ['valve', 'secret', 'chest', 'exit']) {
      const i = sites.findIndex((s) => s.kind === kind)
      if (i >= 0) j = use(j, i)
    }
    for (const p of j.party.build.skills.filter((s) => s.labels.includes('Transferable')))
      j = advance(j, { type: 'resell', skill: { name: p.name } })
  }
  const battle = visit(advance(j, { type: 'buy', index: 2 }), 92)
  return advance(battle, { type: 'pick', index: 0 })
}
