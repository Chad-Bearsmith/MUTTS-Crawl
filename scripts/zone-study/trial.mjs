// Matched study harness shared by 31c and 31d. Observe without changing commands.
import assert from 'node:assert/strict'
import { combat, reportStep, finished, previewUse } from '../../src/rules/combat.ts'
import { outcome } from '../../src/rules/effects.ts'
import { decision } from '../../src/encounters/decisions.ts'
import { choice } from '../review12.mjs'
const exposed = (u) => !u.removed && u.conditions.some((c) => c.environment)
const normal = (conditions) => conditions.filter((c) => !c.environment)
export function trial(spec, record, observe) {
  let c = combat(spec)
  const signals = new Set(),
    used = {},
    home = {},
    moves = []
  function mark(u, signal) {
    signals.add(signal)
    signals.add((u.allied ? 'ally' : 'foe') + signal)
  }
  for (let n = 0; !finished(c) && n < 1500; n++) {
    const d = decision(c)
    const cmd = d.auto ?? choice(c, d, used).cmd
    const pre = c.state,
      field = pre.field
    const get = (id) => field.find((u) => u.id === id)
    const { next, result } = reportStep(c, cmd)
    if (cmd.type === 'deploy') home[pre.time.active] = cmd.zone
    if (cmd.type === 'move') moves.push([cmd.id, cmd.zone])
    if (record) {
      observe?.(pre, cmd, next.state, result)
      for (const u of next.state.field) if (exposed(u)) mark(u, 'present')
      // Compare the same declaration with just the source removed on its
      // caster. Count only the selected Skill, never unchosen menu previews.
      if (cmd.type === 'use' && exposed(get(cmd.id))) {
        const u = get(cmd.id)
        const before = previewUse(c, cmd)
        const updated = field.map((v) => (v === u ? { ...v, conditions: normal(v.conditions) } : v))
        const clear = previewUse({ ...c, state: { ...pre, field: updated } }, cmd)
        if (before.total !== clear.total) {
          mark(u, 'roll')
          mark(u, 'numeric')
        }
      }
      // Replay each resolved effect with the real initial roll, reactions and
      // target snapshot. Assert our reconstruction matches the engine first.
      if (cmd.type === 'pass' && Array.isArray(result?.results)) {
        const f = pre.stack.at(-1)
        for (const { id, results } of result.results) {
          const u = get(id)
          if (!u || !exposed(u)) continue
          const r = {
            initial: f.event.initial,
            critical: f.critical,
            own: f.event.kind === 'Other' || id === f.event.source,
            tags: f.use.tags,
            ...f.adjustments.get(id),
          }
          const parts = f.use.parts.find((v) => v.id === id).effects
          for (const [i, a] of results.entries()) {
            const e = parts[cmd.choices?.order?.[id]?.[i] ?? i].effect
            if (!['Bane', 'Boon', 'Damage', 'Recover'].includes(e.kind)) continue
            const withZone = outcome(u.conditions, r, e)
            assert.equal(a.final, withZone.final)
            const clear = outcome(normal(u.conditions), r, e)
            if (clear.final !== a.final) {
              mark(u, 'effect')
              mark(u, 'numeric')
            }
          }
        }
      }
    }
    c = next
  }
  assert(finished(c), 'Command limit at ' + spec.seed)
  return { signals: [...signals], home, moves, rounds: c.state.time.round - 2, win: c.stage === 'won' }
}
