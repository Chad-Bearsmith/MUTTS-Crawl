import type { Journey } from './journey.ts'
import { area } from '../world/travel.ts'

export type Journal = {
  rooms: string[]
  creatures: string[]
  tags: string[]
  achievements: string[]
}
export const empty: Journal = { rooms: [], creatures: [], tags: [], achievements: [] }
function union(old: string[], current: string[]) {
  return Array.from(new Set([...old, ...current])).sort()
}

// Cross-Journey records grant no power or access. Read all visited floors on resume.
export function discoverEntries(book: Journal, j: Journey): Journal {
  const { battle, dungeon: d, world } = j
  const sights = world.found.length
    ? area(j).sites.flatMap((s) => (s.type === 'vista' && world.found.includes(s.id) ? [s.name] : []))
    : []
  const rooms =
    d?.floors.flatMap((floor, i) => floor.visited.map((index) => d.maps[i].rooms[index].name)) ?? []
  const achievements = [
    ...sights,
    ...(j.wins ? ['First Victory'] : []),
    ...(d?.complete ? [d.kiln ? 'Glassmaker' : 'Bell Keeper'] : []),
    ...(d?.floors.some((f) => f.drained) ? ['Waterwright'] : []),
    ...(d?.floors.some((f, i) => f.visited.length === d.maps[i].rooms.length) ? ['Cartographer'] : []),
  ]
  return {
    rooms: union(book.rooms, rooms),
    achievements: union(book.achievements, achievements),
    creatures: union(
      book.creatures,
      battle ? Object.keys(battle.tiers).map((id) => battle.cast[id].form.name) : []
    ),
    tags: union(
      book.tags,
      battle ? battle.combat.state.field.flatMap((u) => u.catalog.flatMap((i) => i.purchase.labels)) : []
    ),
  }
}
