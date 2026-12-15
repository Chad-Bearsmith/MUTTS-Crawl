import { useEffect, useState } from 'react'
import { readSlot, writeSlot } from '../storage.ts'
import type { Journey } from '../journey/journey.ts'
import { empty, discoverEntries, type Journal } from '../journey/discoveries.ts'
const slot = 'field-journal-v3'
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
  return { book: book ?? empty, error }
}
export function Records({ journal }: { journal: ReturnType<typeof useJournal> }) {
  const { book, error } = journal
  return (
    <>
      <h3>Permanent Discoveries</h3>
      <p>
        Shared across Journeys on this device. Exported Journeys contain the character, travel and active
        dungeon.
      </p>
      {error && <p role="alert">Unable to save discoveries on this device.</p>}
      <p>{book.achievements.join(' · ') || 'Explore the Belfry to earn achievements.'}</p>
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
