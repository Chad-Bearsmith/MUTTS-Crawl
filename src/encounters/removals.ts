// SRD 35 · Multiremoval. One entry per eligible condition on each actual
// recipient. Only indexes are serialized, never imported condition names.
import { removalPool, type TargetChoice } from '../rules/resolution.ts'
import type { Binding } from '../rules/library.ts'
import type { Unit } from '../rules/runtime.ts'
import type { Input } from '../rules/combat.ts'
import type { Option } from './decisions.ts'

export type Removal = ReturnType<typeof removalPool>[number] & { target: string }
export function removalList(field: Unit[], parts: { id: string }[], bindings: Binding[]) {
  if (!bindings.some((b) => b.id === 'unique.multiremoval')) return
  const choices = parts.flatMap(({ id }) => {
    const t = field.find((t) => t.id === id)!
    return removalPool(t.conditions, bindings).map((c) => ({ ...c, target: id }))
  })
  return choices.length ? choices : undefined
}

export type PickIndex = number | { index: number; remove: number[] }
export function selection(entries: Removal[], indexes: number[]) {
  const remove: NonNullable<TargetChoice['remove']> = Object.create(null)
  if (!Array.isArray(indexes) || indexes.length > entries.length) throw Error('Invalid removal list')
  let prior = -1
  for (const i of indexes) {
    if (!Number.isSafeInteger(i) || i <= prior || i >= entries.length)
      throw Error('Invalid removal index')
    const { target, kind, name } = entries[i]
    ;(remove[target] ??= []).push({ kind, name })
    prior = i
  }
  return indexes.length ? remove : undefined
}
export function picked(options: Option[], pick: PickIndex): { option: Option; cmd: Input } {
  const index = typeof pick === 'number' ? pick : pick?.index
  if (!Number.isSafeInteger(index) || index < 0 || index >= options.length)
    throw Error('Unavailable decision')
  const option = options[index],
    { cmd, removals } = option
  if (typeof pick === 'number') return { option, cmd }
  if (
    !removals ||
    (cmd.type !== 'use' && cmd.type !== 'release' && cmd.type !== 'resolve') ||
    !cmd.choice
  )
    throw Error('Unexpected removal')
  const remove = selection(removals, pick.remove)
  if (cmd.type === 'use') return { option, cmd: { ...cmd, choice: { ...cmd.choice, remove } } }
  return { option, cmd: { ...cmd, choice: { ...cmd.choice, remove } } }
}
