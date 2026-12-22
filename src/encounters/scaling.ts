// Crawl Build Review 11. The selector spends only its own seeded draws.
import { equipment } from '../rules/equipment.ts'
import type { Build } from '../rules/build.ts'
import { budget, enemyPackages, type EnemyPackage } from '../rules/creation.ts'
import { stream } from '../rules/construction.ts'

// Review 46. Read purchases once from each owner, never runtime copies of
// Shared Skills. Pre-46 command histories need the former owner-only score.
export function powerValue(b: Build, prior = false) {
  const fixed = new Set(b.skills.filter(equipment).map((p) => p.name))
  const candidates = prior
    ? b.skills
    : [...b.skills, ...b.independent.flatMap((i) => (fixed.has(i.ownerSkill) ? [] : i.skills))]
  const pool = candidates
    .filter(
      (p) =>
        p.fn !== 'Flaw' &&
        p.purpose !== 'Flaw' &&
        !p.bindings.some((t) => t.id === 'reward.uses') &&
        (prior || !equipment(p))
    )
    .map((p) => p.points)
  pool.push(b.universal.reduce((n, p) => n + p.points, 0))
  const top = pool.sort((a, b) => b - a).slice(0, 5)
  return top.reduce((n, p) => n + p, 0) / top.length
}

// The next Foe and the preceding Boss share a budget. Both can appear.
const bands = new Map<number, EnemyPackage[]>()
for (const tier of enemyPackages) {
  const limit = budget(tier).limit
  bands.set(limit, [...(bands.get(limit) ?? []), tier])
}
const limits = [...bands.keys()].sort((a, b) => a - b)
export function powerBand(b: Build, prior = false) {
  const value = powerValue(b, prior)
  return limits.findLast((limit) => limit <= value) ?? limits[0]
}
type Role = 'ordinary' | 'guard' | 'final'
export function opponentTier(seed: number, ceiling: number, role: Role = 'ordinary', guardSteps = 1) {
  const last = limits.indexOf(ceiling)
  if (last < 0) throw Error('Unknown encounter budget')
  const r = stream((seed ^ 0x41acd8b2) >>> 0)
  if (role === 'guard' && ![1, 2, 3].includes(guardSteps)) throw Error('Invalid guard budget')
  // Preserve easier routes after a promotion. Earlier guards step down.
  const shift =
    role === 'final' ? r.pick([0, 0, 1]) : role === 'guard' ? guardSteps : r.pick([0, 0, 1, 1, 2])
  const options = bands.get(limits[Math.max(0, last - shift)])!
  return role === 'final' ? (options.find((t) => t.endsWith(' Boss')) ?? options[0]) : r.pick(options)
}
export function encounterKind(tier: EnemyPackage) {
  return tier.endsWith(' Boss') ? 'Boss' : tier.endsWith(' Elite') ? 'Elite' : 'Skirmish'
}
export function requiredFights(seed: number, depth: number, ceiling: number) {
  const max = Math.min(depth, ceiling >= 175 ? 3 : ceiling >= 125 ? 2 : 1)
  return 1 + stream((seed ^ 0x29d8f14c) >>> 0).draw(max)
}
