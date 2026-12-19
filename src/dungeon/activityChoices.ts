import type { Journey } from '../journey/journey.ts'
import { clearFatigue } from '../rules/advancement.ts'
import type { Unit } from '../rules/runtime.ts'
import { downtime } from './downtime.ts'

export function canRest(u: Unit) {
  if (u.damage > 0) return true
  const conditions = structuredClone(u.conditions)
  clearFatigue(conditions)
  return conditions.some((c, i) => {
    const before = u.conditions[i]
    return c.magnitude !== before.magnitude || (c.static ?? 0) !== (before.static ?? 0)
  })
}

// Only preview a roll that is already pending. Downtime has no spendable AP.
// Compare the affected units after costs, caps and any Regenerate effects.
export function recoveryChoices(j: Journey) {
  if (!j.camp?.critical) throw Error('No pending Recovery roll')
  function resolve(choice: 'double' | 'flair') {
    const preview = { ...j }
    downtime(preview, { type: 'campCritical', choice })
    return preview.party.field
  }
  const advantage = resolve('flair')
  const double = resolve('double')
  const extra = double.some(
    (u, i) =>
      u.damage !== advantage[i].damage ||
      JSON.stringify(u.conditions) !== JSON.stringify(advantage[i].conditions)
  )
  return { advantage, double: extra ? double : undefined }
}
