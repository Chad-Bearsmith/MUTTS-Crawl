import { useEffect, useState } from 'react'
import { readSlot, writeSlot } from '../storage.ts'
import { appearance, forms, modelOf } from '../encounters/cast.ts'
import type { Journey } from './journey.ts'
import { readBestiary, recordCreatures } from './bestiary.ts'

const slot = 'bestiary-v1'
type Book = { creatures: string[]; drawings: Record<string, string> }
// The form is the record. Retain only its first approved headshot when a
// form has two drawings. No counts, individual Enemy names or builds.
export function useBestiary(battle?: Journey['battle']) {
  const [book, set] = useState<Book>()
  const [error, warn] = useState(false)
  useEffect(() => {
    let live = true
    readSlot(slot)
      .then((data) => {
        if (!live) return
        const creatures = data ? readBestiary(data) : []
        const choices = data ? JSON.parse(data).drawings : {}
        const drawings: Record<string, string> = {}
        for (const name of creatures) {
          const form = forms.find((f) => f.name === name && (f.pool === 'shared' || f.pool === 'enemy'))
          if (!form) throw Error('Unknown Bestiary form')
          const ids = [0, 1].map((n) => modelOf(appearance(form, n, name)))
          drawings[name] = ids.includes(choices?.[name]) ? choices[name] : ids[0]
        }
        set({ creatures, drawings })
      })
      .catch(() => {
        if (live) warn(true)
      })
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    if (!book || !battle) return
    const creatures = recordCreatures(book.creatures, battle)
    if (creatures === book.creatures) return
    const drawings = { ...book.drawings }
    for (const id of Object.keys(battle.tiers)) {
      const look = battle.cast[id]
      drawings[look.form.name] ??= modelOf(look)
    }
    const next = { creatures, drawings }
    set(next)
    writeSlot(slot, JSON.stringify(next)).catch(() => warn(true))
  }, [battle, book])
  return { creatures: book?.creatures ?? [], drawings: book?.drawings ?? {}, error }
}
