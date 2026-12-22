// Wealth & Rewards. The two No Improvement Tags have different contexts.
// Identify Equipment by its ownership rules, never by its display name.
import type { Purchase } from './construction.ts'

export const independentGear = (p: Purchase) =>
  p.fn === 'Independent' && p.bindings.some((b) => b.id === 'reward-independent.no-improvement')

// A purchased Independent's personal kit is bound to that body. These
// Skills cannot be traded on their own or consumed as temporary gear.
export const fixedPersonalSkill = (p: Purchase) =>
  ['Action', 'Reaction', 'Passive'].includes(p.fn) &&
  p.bindings.some((t) => t.id === 'reward-restriction.no-improvement') &&
  !p.bindings.some((t) =>
    [
      'reward.uses',
      'reward-unique.transferable',
      'reward-unique.attached-to-x',
      'unique.shared',
      'unique.shared-only',
    ].includes(t.id)
  )

export const attached = (p: Purchase) => p.bindings.some((b) => b.id === 'reward-unique.attached-to-x')

export const equipment = (p: Purchase) =>
  independentGear(p) || attached(p) || p.bindings.some((b) => b.id === 'reward-unique.transferable')

export function attachments(kit: Purchase[], main: Purchase) {
  return kit.filter((p) =>
    p.bindings.some((b) => b.id === 'reward-unique.attached-to-x' && b.x === main.name)
  )
}

// Only the transferable root can be offered. A finite-use or unsecured
// part excludes its entire set, including when held by an Independent.
export function durable(kit: Purchase[], p: Purchase) {
  return (
    ['Action', 'Reaction', 'Passive'].includes(p.fn) &&
    !attached(p) &&
    p.bindings.some((b) => b.id === 'reward-unique.transferable') &&
    [p, ...attachments(kit, p)].every(
      (part) =>
        !part.unsecured &&
        part.bindings.some((b) => b.id === 'reward-restriction.no-improvement') &&
        !part.bindings.some((b) => b.id === 'reward.uses')
    )
  )
}

// SRD 35, Skill Advancement and Wealth & Rewards. Price each purchase
// separately at twice its progressive Learning Cost, including attachments.
export function price(bp: number) {
  if (!Number.isSafeInteger(bp) || bp < 1) throw Error('Invalid BP')
  let cost = Math.min(bp, 100) * 2
  for (let extra = bp - 100, rate = 10; extra > 0; extra -= 50, rate *= 5) {
    cost += Math.min(extra, 50) * rate
    if (!Number.isSafeInteger(cost)) throw Error('Invalid equipment price')
  }
  return cost
}
