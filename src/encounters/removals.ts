// SRD 35 · Multiremoval. One entry per eligible condition on each actual
// recipient. Only indexes are serialized, never imported condition names.
import {
  fitsRemoval,
  removalLimit,
  removalPool,
  type RemovalLimit,
  type TargetChoice,
} from '../rules/resolution.ts'
import type { Binding } from '../rules/library.ts'
import type { Unit } from '../rules/runtime.ts'
import type { Input } from '../rules/combat.ts'
import type { Option } from './decisions.ts'

export type Removal = ReturnType<typeof removalPool>[number] & { target: string }
export type RemovalMenu = { removals: Removal[]; limit?: RemovalLimit }

// Which skills already used a second step before Review 57? This is
// also how replay distinguishes older targeting formats.
export function stagedRemoval(bindings: Binding[], flat: boolean) {
  return (
    bindings.some((b) => b.id === 'unique.multiremoval') ||
    (!flat &&
      bindings.some((b) =>
        ['unique.multitarget-n', 'unique.explosive-n', 'unique.n-targets'].includes(b.id)
      ) &&
      bindings.some((b) => ['effect.remove', 'effect.remove-bane', 'effect.remove-boon'].includes(b.id)))
  )
}
export function removalMenu(
  field: Unit[],
  parts: { id: string }[],
  bindings: Binding[]
): RemovalMenu | undefined {
  const removals = parts.flatMap(({ id }) => {
    const t = field.find((t) => t.id === id)!
    return removalPool(t.conditions, bindings).map((c) => ({ ...c, target: id }))
  })
  if (!removals.length) return
  return { removals, limit: removalLimit(bindings) }
}

// Replace an incompatible selection on this recipient only. Preserve other
// recipients and use a typed slot in preference to a general one.
export function toggleRemoval(menu: RemovalMenu, checked: number[], i: number) {
  if (checked.includes(i)) return checked.filter((k) => k !== i)
  const { removals, limit } = menu
  const item = removals[i]
  const same = checked.filter((k) => removals[k].target === item.target)
  let replace: number | undefined
  if (limit && !fitsRemoval(limit, [...same.map((k) => removals[k]), item])) {
    replace = same.find((k) => removals[k].kind === item.kind) ?? same[0]
  }
  return [...checked.filter((k) => k !== replace), i].sort((a, b) => a - b)
}

// Neutral sources can offer both kinds of useful removal. Rank per effect,
// honour the typed slots and return the original, ordered menu indexes.
export function helpfulRemovals(
  menu: RemovalMenu,
  friendly: (id: string) => boolean,
  value?: (item: Removal) => number | undefined
) {
  const { removals, limit } = menu
  const used = new Map<string, Removal[]>()
  return removals
    .map((item, i) => ({
      item,
      i,
      score: value?.(item) ?? (friendly(item.target) === (item.kind === 'Bane') ? 1 : 0),
    }))
    .filter((t) => t.score > 0)
    .sort((a, b) => b.score - a.score)
    .flatMap(({ item, i }) => {
      const next = [...(used.get(item.target) ?? []), item]
      if (limit && !fitsRemoval(limit, next)) return []
      used.set(item.target, next)
      return [i]
    })
    .sort((a, b) => a - b)
}

import { configure, type Settings } from './configuration.ts'
export type PickIndex =
  | number
  | { index: number; remove: number[] }
  | { index: number; settings: Settings }
  | { index: number; boons: number[] }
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
  if ('settings' in pick) {
    if (!pick.settings || !option.setup || (cmd.type !== 'deploy' && cmd.type !== 'summon'))
      throw Error('Unexpected deployment')
    return { option, cmd: configure(cmd, option.setup, pick.settings) }
  }
  if ('boons' in pick) {
    if (
      cmd.type !== 'activate' ||
      !Array.isArray(pick.boons) ||
      !pick.boons.length ||
      pick.boons.length > cmd.boons.length
    )
      throw Error('Invalid Boon selection')
    const boons = pick.boons.map((n, i) => {
      if (
        !Number.isSafeInteger(n) ||
        n < 0 ||
        n >= cmd.boons.length ||
        (i > 0 && n <= pick.boons[i - 1])
      )
        throw Error('Invalid Boon selection')
      return cmd.boons[n]
    })
    return { option, cmd: { ...cmd, boons } }
  }
  if (
    !removals ||
    (cmd.type !== 'use' && cmd.type !== 'release' && cmd.type !== 'resolve') ||
    !cmd.choice
  )
    throw Error('Unexpected removal')
  const remove = selection(removals, pick.remove)
  if (option.limit && remove) {
    for (const selected of Object.values(remove))
      if (!fitsRemoval(option.limit, selected)) throw Error('Unexpected selection')
  }
  if (cmd.type === 'use') return { option, cmd: { ...cmd, choice: { ...cmd.choice, remove } } }
  return { option, cmd: { ...cmd, choice: { ...cmd.choice, remove } } }
}
