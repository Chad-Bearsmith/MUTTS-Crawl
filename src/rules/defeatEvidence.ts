// Facts live only for this fight, derived from resolved effects in replay.
// No UI strings, enemy inventory, delayed forecasts or extra dice.
import type { Combat } from './combat.ts'
import type { Evidence } from './consequences.ts'
import { active, nameOf } from './conditions.ts'
import type { pass } from './encounter.ts'
type Result = NonNullable<ReturnType<typeof pass>>
type Order = NonNullable<Parameters<typeof pass>[1]>['order']
export function observe(before: Combat, after: Combat, e: Evidence, result: Result, order?: Order) {
  const frame = before.state.stack.at(-1)
  if (!frame || !('results' in result) || !result.results) return
  const src = frame.event.source
  const player = (c: Combat) => c.state.field.find((u) => u.id === 'player')!
  const prior = player(before),
    next = player(after)
  const source = after.state.field.find((u) => u.id === src)
  const enemy = source?.allied === false
  const skill = src === 'player' && frame.skill ? JSON.parse(frame.skill)[1] : undefined
  const own = typeof skill === 'string' && !frame.use.tags.includes('Unreducable')
  const note = (list: string[], value: string) => {
    if (!list.includes(value)) list.push(value)
  }
  const magnitude = (u: typeof prior, kind: string, name: string) =>
    active(u.conditions).find((c) => c.kind === kind && nameOf(c) === name)?.magnitude ?? 0
  for (const g of result.results) {
    const part = frame.use.parts.find((t) => t.id === g.id)
    if (!part) continue
    for (const [i, o] of g.results.entries()) {
      const x = part.effects[order?.[g.id]?.[i] ?? i]
      if (!x || x.wait) continue
      const f = x.effect
      if (typeof skill === 'string') {
        note((e.used ??= []), skill)
        if (f.kind === 'Defend' && !o.success) {
          e.failed = skill
          e.failedRound = before.state.time.round
        }
      }
      if (g.id !== 'player' || !o.success || o.final <= 0) continue
      if (f.kind === 'Damage' && enemy) {
        note((e.hits ??= []), f.label)
        if (next.defeated && !prior.defeated && prior.damage + o.final >= prior.threshold) {
          e.type = f.label
          e.recurs = !source.defeated && !source.removed
        }
      }
      if (f.kind === 'Bane' && enemy) note((e.banes ??= []), nameOf(f.condition))
      if (own && f.kind === 'Boon' && magnitude(next, 'Boon', nameOf(f.condition)) > 0) {
        note((e.bolsters ??= []), skill)
        note((e.boons ??= []), nameOf(f.condition))
      }
      if (own && f.kind === 'Recover' && prior.damage > next.damage) note((e.healers ??= []), skill)
      if (f.kind === 'Remove') {
        const { kind, name } = f.selected
        if (magnitude(prior, kind, name) <= magnitude(next, kind, name)) continue
        if (own && kind === 'Bane') note((e.cleansers ??= []), skill)
        if (enemy && kind === 'Boon') note((e.lost ??= []), name)
      }
    }
  }
  if (!next.defeated) {
    delete e.type
    delete e.recurs
  }
}
