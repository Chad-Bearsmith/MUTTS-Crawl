import { useEffect, useState } from 'react'
import { readSlot, writeSlot } from '../storage.ts'
import type { Journey } from '../journey/journey.ts'
import { valley } from '../world/region.ts'
import { here, progress } from './explore.ts'
const empty = {
  rooms: [] as string[],
  creatures: [] as string[],
  tags: [] as string[],
  achievements: [] as string[],
  variant: false,
}
export type Journal = typeof empty
const slot = 'belfry-journal-v1'
function union(old: string[], current: string[]) {
  return Array.from(new Set([...old, ...current])).sort()
}
// Cross-Journey discoveries are cosmetic. Replay and all rules ignore them.
export function discoverEntries(book: Journal, j: Journey) {
  const d = j.dungeon
  if (!d) {
    if (!j.world.found.length) return book
    const sights = valley(j.seed).sites.filter((s) => s.type === 'vista' && j.world.found.includes(s.id))
    return {
      ...book,
      achievements: union(
        book.achievements,
        sights.map((s) => s.name)
      ),
    }
  }
  const rooms = union(
    book.rooms,
    progress(d).visited.map((i) => here(d).rooms[i].name)
  )
  const creatures = union(book.creatures, j.battle?.belfry ? [j.battle.cast.enemy0.form.name] : [])
  const tags = union(
    book.tags,
    j.battle?.belfry
      ? j.battle.combat.state.field.flatMap((u) => u.catalog.flatMap((i) => i.purchase.labels))
      : []
  )
  const achievements = union(book.achievements, [
    ...(d.complete ? [d.kiln ? 'Glassmaker' : 'Bell Keeper'] : []),
    ...(d.floors.some((f) => f.drained) ? ['Waterwright'] : []),
    ...(d.floors.some((f) => f.cleared.length) ? ['First Victory'] : []),
    ...(d.floors.some((f, i) => f.visited.length === d.maps[i].rooms.length) ? ['Cartographer'] : []),
  ])
  return { rooms, creatures, tags, achievements, variant: book.variant }
}
export function useJournal(j?: Journey) {
  const [book, set] = useState<Journal>(),
    [error, warn] = useState(false)
  useEffect(() => {
    let live = true
    readSlot(slot)
      .then((data) => {
        if (live) set(data ? JSON.parse(data) : empty)
      })
      .catch(() => warn(true))
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    if (!j || !book) return
    const next = discoverEntries(book, j)
    if (JSON.stringify(book) !== JSON.stringify(next)) set(next)
  }, [j, book])
  useEffect(() => {
    if (book) writeSlot(slot, JSON.stringify(book)).catch(() => warn(true))
  }, [book])
  return { book: book ?? empty, error, toggle: () => set((b) => b && { ...b, variant: !b.variant }) }
}
export function Records({ journal }: { journal: ReturnType<typeof useJournal> }) {
  const { book, error, toggle } = journal
  return (
    <>
      <h3>Permanent Discoveries</h3>
      <p>
        Shared across Journeys on this device. Exported Journeys contain the character, travel and active
        dungeon.
      </p>
      {error && <p role="alert">Unable to save discoveries on this device.</p>}
      <p>{book.achievements.join(' · ') || 'Explore the Belfry to earn achievements.'}</p>
      <button aria-pressed={book.variant} onClick={toggle}>
        Tideglass Colors · {book.variant ? 'On' : 'Off'}
      </button>
      <p>Change Rowan’s colors on the dungeon map.</p>
      <details>
        <summary>Rooms · {book.rooms.length}</summary>
        {book.rooms.join(' · ')}
      </details>
      <details>
        <summary>Bestiary · {book.creatures.length}</summary>
        {book.creatures.join(' · ')}
      </details>
      <details>
        <summary>Tags · {book.tags.length}</summary>
        {book.tags.map((t) => '[' + t + ']').join(' ')}
      </details>
    </>
  )
}
