// Crawl design policy, Skill & Build Design Guide, “Hard checks”. This is a
// construction screen. Combat legality and BP pricing belong to the SRD engine.
import { concrete } from './bindings.ts'
import type { Build } from './build.ts'
import { lookup } from './library.ts'
import { prepare, refresh, unit } from './runtime.ts'

// Damage choices belong on one purchase. Keep all other differences, including
// how a Reaction opens, the precise range, named resources and timing.
export function checkDistinctChoices(b: Build) {
  for (const kit of [b, ...b.independent]) {
    const seen = new Set<string>()
    for (const p of kit.skills) {
      if (p.fn !== 'Action' && p.fn !== 'Reaction') continue
      const tags = p.bindings.map(concrete)
      const damage = (id: string) => lookup(id).category === 'Damage'
      const signature = JSON.stringify([
        tags.some((t) => damage(t.id)),
        tags
          .filter((t) => !damage(t.id))
          .map((t) => JSON.stringify([t.id, t.n, t.x, t.z]))
          .sort(),
      ])
      if (seen.has(signature)) throw Error('Duplicate choice or Damage-only variation')
      seen.add(signature)
    }
  }
}

// Look for a repeatable route at a reachable distance. Test the owner alone,
// with no stored resources, against a bare target. Different Actions can cover
// different wound states. The pilot separately tests travel, odds and counters.
export function hasDamagePlan(b: Build, side: 'player' | 'enemy') {
  const routes = b.skills.flatMap((p) => {
    if (
      p.fn !== 'Action' ||
      !p.labels.includes('Attack') ||
      p.bindings.some((t) => t.id === 'restriction.charges')
    )
      return []
    const types = p.bindings.map((t) => lookup(t.id)).filter((t) => t.category === 'Damage')
    // The Enemy approaches to one Zone. It cannot pursue into the same Zone.
    const gaps = side === 'enemy' ? [1, 2, 3, 4] : [1, 0, 2, 3, 4]
    const gap = gaps.find((n) => p.labels.includes('Any') || p.labels.includes(String(n)))
    if (gap === undefined || !types.length) return []
    const area = p.bindings.find((b) => b.id === 'unique.explosive-n' || b.id === 'unique.multitarget-n')
    const zones = area
      ? gaps
          .filter((g) => p.labels.includes('Any') || p.labels.includes(String(g)))
          .slice(0, area.n)
          .map((g) => g + 1)
      : undefined
    return [
      { name: p.name, gap, damage: types[0].label, zones, explosive: area?.id === 'unique.explosive-n' },
    ]
  })
  if (!routes.length) return false
  const base = {
    id: 'owner',
    allied: true,
    zone: 1,
    damage: 0,
    threshold: 0,
    defeated: false,
    conditions: [],
  }
  const owner = unit(base, 2, [...b.universal, ...b.skills])
  for (const hurt of [false, true]) {
    if (hurt) {
      owner.damage = Math.ceil(owner.threshold / 2)
      refresh(owner)
    }
    for (const damage of [0, 75]) {
      const target = { ...owner, id: 'opponent', allied: false, conditions: [], threshold: 150, damage }
      const available = routes.some((route) => {
        target.zone = 1 + route.gap
        try {
          prepare([owner, target], owner, route.name, {
            active: owner.id,
            turn: 1,
            round: 1,
            targets: route.explosive ? [] : [target.id],
            zones: route.zones,
            ...(route.explosive ? { includeSelf: false } : {}),
            damage: route.damage,
          })
          return true
        } catch {
          // An unmet prerequisite can be fine if another route works here.
          return false
        }
      })
      if (!available) return false
    }
  }
  return true
}
