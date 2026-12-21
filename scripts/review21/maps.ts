// Produce fixed, native approach frames with the current game painters.
// The only substituted object at each site is the group's lead appearance.
import { journey } from '../../src/journey/journey.ts'
import { area, travel } from '../../src/world/travel.ts'
import { grid, load, painter } from '../../src/exploration/scene.ts'
import { pass, node, inReach, px, py } from '../../src/exploration/navigation.ts'
import { visit } from '../../src/dungeon/expedition.ts'
import { here } from '../../src/dungeon/explore.ts'
import { modelOf, type Look } from '../../src/encounters/cast.ts'
import { figures } from '../../src/exploration/masters.ts'
import { Y } from '../../src/dungeon/layout.ts'
const context = ['bellwater', 'meadow', 'belfry', 'kiln', 'causeway', 'causeway', 'forge']
async function paint(i: number, lead: Look, first: number) {
  for (let n = first; n < first + 160; n++) {
    const j = journey(n, 0)
    travel(j, { type: 'explore', native: true })
    if (i === 2 || i === 3) visit(j, { type: 'enter', entrance: i, kiln: i === 3 })
    const g = grid(j),
      sites = area(j).sites
    for (const o of g.marks) {
      if (o.kind !== 'enemy') continue
      const site = sites[o.i]
      if (
        j.dungeon
          ? here(j.dungeon).spawns[o.i].guardian
          : !('stage' in site) || site.stage !== context[i]
      )
        continue
      if ((i === 4 || i === 5) && Math.abs(Y(sites[o.i].pos) - Y(sites[5].pos)) <= 4 !== (i === 5))
        continue
      const foot = node(o.x - 80, o.y + 8)
      if (!inReach(foot, o) || !pass(g, foot)) continue
      const art = await load(j)
      const img = new Image()
      img.src = figures[modelOf(lead)][0]
      await img.decode()
      art.images['enemy' + o.i] = img
      const scene = painter(j, art, (e) => {
        throw Error(String(e))
      })
      const canvas = document.createElement('canvas')
      canvas.width = 680
      canvas.height = 540
      const ctx = canvas.getContext('2d')!
      if (!scene.draw(ctx, j, px(foot), py(foot), false)) throw Error('Ground not ready')
      const [x, y] = scene.point(0, 0)
      scene.close()
      return { n, x: o.x - x, y: o.y - y, url: canvas.toDataURL() }
    }
  }
  throw Error('No approach for ' + i)
}
Object.assign(window, { paint })
