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
