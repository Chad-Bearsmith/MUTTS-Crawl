// Recipient IDs always come from the previewed parts, including Explosive
// which has no explicit target IDs on the command. No independent range test.
import type { Actor, Command } from './types.ts'
export const same = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))
export const exact = (opts: Command[], ids: string[]) => opts.find((o) => same(o.ids, ids))
export function initial(opts: Command[], preferred?: string) {
  const legal = opts.filter((o) => !o.ids.includes('player'))
  return (legal.find((o) => o.ids.includes(preferred ?? '')) ?? legal[0] ?? opts[0])?.ids ?? []
}
export function status(opts: Command[], unit: Actor, ids: string[], area: boolean) {
  if (unit.removed || unit.defeated) return 'Defeated'
  if (ids.includes(unit.id)) return 'Selected'
  if (!opts.some((o) => o.ids.includes(unit.id))) return opts.length ? 'Out of Range' : 'Unavailable'
  if (area || !ids.length || opts.every((o) => o.ids.length <= 1)) return ''
  if (exact(opts, [...ids, unit.id])) return ''
  if (opts.some((o) => o.zone !== undefined && o.ids.includes(unit.id))) return 'Other Zone'
  return 'Limit Reached'
}
export function select(opts: Command[], current: string[], id: string, area: boolean) {
  if (area) {
    if (id !== 'player' && current.includes(id)) return []
    const matching = opts.filter((o) => o.ids.includes(id))
    if (id === 'player' && current.includes(id))
      return (
        exact(
          opts,
          current.filter((x) => x !== id)
        )?.ids ?? current
      )
    return (matching.find((o) => !o.ids.includes('player')) ?? matching[0])?.ids ?? current
  }
  if (opts.every((o) => o.ids.length <= 1)) return exact(opts, [id])?.ids ?? current
  if (current.includes(id)) return current.filter((x) => x !== id)
  return exact(opts, [...current, id])?.ids ?? current
}
