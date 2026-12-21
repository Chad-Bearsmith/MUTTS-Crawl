// Keep the engine's original options and replay indices. Explosive commands
// have no explicit targets. Preview parts contain the actual recipients.
import type { Option } from './decisions.ts'
export type Aim = { ids: string[]; choices: Option[] }
export const same = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))
export const exact = (sets: Aim[], ids: string[]) => sets.find((s) => same(s.ids, ids))

export function targets(options: Option[]) {
  const sets: Aim[] = []
  const seen = new Set<string>()
  const deferred: Option[] = []
  for (const o of options) {
    if (o.cmd.type !== 'use') continue
    const ids = o.preview?.parts.map((t) => t.id) ?? o.cmd.choice.targets
    if (!ids.length) {
      deferred.push(o)
      continue
    }
    const { includeSelf, ...rest } = o.cmd.choice
    if (includeSelf !== undefined) {
      const key = JSON.stringify([ids, rest])
      if (seen.has(key)) continue
      seen.add(key)
    }
    const set = exact(sets, ids)
    if (set) set.choices.push(o)
    else sets.push({ ids, choices: [o] })
  }
  return { sets, deferred }
}
export function choose(sets: Aim[], current: string[], id: string, area: boolean, caster: string) {
  const matching = sets.filter((s) => s.ids.includes(id))
  if (!matching.length) return current
  if (area) {
    if (current.includes(id)) {
      if (id === caster)
        return (
          exact(
            sets,
            current.filter((t) => t !== id)
          )?.ids ?? current
        )
      return []
    }
    // Prefer the selected Zone when toggling the caster or adding a second Zone.
    const ordered = matching.filter((s) => current.every((t) => s.ids.includes(t)))
    const pool = ordered.length ? ordered : matching
    return (pool.find((s) => !s.ids.includes(caster)) ?? pool[0]).ids
  }
  if (sets.every((s) => s.ids.length <= 1)) return [id]
  if (current.includes(id)) return current.filter((t) => t !== id)
  const next = [...current, id]
  return matching.some((s) => next.every((t) => s.ids.includes(t))) ? next : current
}
