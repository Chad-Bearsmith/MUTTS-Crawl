// SRD 35, Tag Variables. Keep the full typed binding for nested effects.
// A condition named by an opponent-facing Tag need not be in our own kit.
import { allowedInCrawl, concrete, domains, labelOf, reference } from './bindings.ts'
import { stream, type Purchase } from './construction.ts'
import { lookup, tags, type Binding } from './library.ts'
import type { Party } from './party.ts'
import type { Reference } from './progression.ts'

export const definitions = tags.filter(
  (t) => t.category !== 'Function' && t.contexts.includes('Skill') && allowedInCrawl(t.id)
)
const fixed = definitions.filter((t) => !t.parameters.length)
const damage = fixed.filter((t) => t.category === 'Damage').map((t) => t.label)
const named = fixed.filter((t) => ['Bane', 'Boon'].includes(t.category) && t.id !== 'bane.control')
const rolled = named.filter((t) => !t.functions || t.functions.includes('Action'))
const conditionNames = new Map(named.map((t) => [t.label, { id: t.id } as Binding]))
const byName = (x: string) => conditionNames.get(x) ?? x
const applied = (b: Binding): Binding =>
  typeof b.x === 'object' && /\.(cumulative-x|delayed-n-x)$/.test(b.id) ? applied(b.x) : b

export function kitContext(s: Party, ref: Reference, p: Purchase) {
  const actor = s.field.find((u) => u.body?.name === ref.independent)!
  const others = actor.catalog
    .map((i) => i.purchase)
    .filter((q) => q.name !== p.name && q.fn !== 'Flaw' && !q.labels.includes('No Improvement'))
  // A Passive can supply a cost, but it cannot be cast on an opponent.
  const directed = others.filter((q) => q.fn === 'Action' || q.fn === 'Reaction')
  const usable = directed.filter(
    (q) =>
      !q.labels.includes('Others') &&
      q.labels.some((l) => ['Self', 'Self Only', '0', 'Any', 'Target Self'].includes(l))
  )
  const personal = [...usable, ...others.filter((q) => q.fn === 'Passive')]
  const personalBoons = personal
    .flatMap((q) => q.bindings.map(applied))
    .filter((b) => lookup(b.id).category === 'Boon')
  const activeBoons = usable
    .flatMap((q) => q.bindings.map(applied))
    .filter((b) => lookup(b.id).category === 'Boon')
  const effects = others.flatMap((q) => q.bindings.map(applied))
  const labels = new Set([...p.labels, ...others.flatMap((q) => [q.name, ...q.labels])])
  const conditions = (category: string) => effects.filter((b) => lookup(b.id).category === category)
  const boons = conditions('Boon'),
    banes = conditions('Bane')
  const staticBoons = new Set(
    others.filter((q) => q.fn === 'Passive').flatMap((q) => q.bindings.map((b) => labelOf(applied(b))))
  )
  const elements = [
    ...new Set(
      [...p.bindings, ...effects]
        .filter((b) => lookup(b.id).category === 'Damage')
        .map((b) => labelOf(b))
    ),
  ]
  return {
    others,
    labels,
    boons,
    banes,
    staticBoons,
    elements,
    personalBoons,
    activeBoons,
    attack: p.labels.includes('Attack'),
    actor,
    allies: s.build.independent.length > 0,
    child: !!ref.independent,
  }
}
export type Kit = ReturnType<typeof kitContext>
const xs = (id: string, names: readonly string[]): Binding[] =>
  [...new Set(names)].map((x) => ({ id, x: byName(x) }))
const conditionName = (b: Binding) => b.z ?? labelOf(concrete(b))

// Draw N once per family. The number of X bindings never multiplies a
// family's weight. N Free and the three targeting modes start at rank one.
export function variants(id: string, k: Kit, r: ReturnType<typeof stream>): Binding[] {
  const t = lookup(id)
  if (!t.parameters.length) return [{ id }]
  const known = [...k.boons, ...k.banes]
  switch (id) {
    case 'unique.n-free':
    case 'unique.multitarget-n':
    case 'unique.explosive-n':
      return [{ id, n: 1 }]
    case 'unique.n-targets':
    case 'restriction.exhausting-n':
      return [{ id, n: 2 }]
    case 'independent.autonomous-n':
      return [1, 2, 3].map((n) => ({ id, n }))
    case 'restriction.charges':
      return [{ id, n: 1 + r.draw(10) }]
    case 'restriction.draining-n':
      return [{ id, n: 1 + r.draw(10) }]
    case 'restriction.delayed-n':
      return [{ id, n: 1 + r.draw(2) }]
    case 'restriction.over-n-10-wounded':
    case 'restriction.under-n-10-wounded':
      return [{ id, n: 1 + r.draw(9) }]
    case 'bane.compel-x':
      return [{ id, x: r.pick(domains(id, {})) }]
    case 'restriction.x-activation':
    case 'independent.x-summon':
      return [
        { id, x: { id: 'restriction.draining-n', n: 1 + r.draw(5) } },
        { id, x: { id: 'restriction.charges', n: 2 + r.draw(4) } },
        { id, x: { id: 'restriction.cooldown-1' } },
      ]
    case 'restriction.use-n-x':
      return k.personalBoons.map((b) => ({ id, n: 1, x: b.z ?? b }))
    case 'restriction.if-x':
      return k.activeBoons.map((x) => ({ id, x: x.z ?? x }))
    case 'restriction.if-target-x':
      return (k.attack ? k.banes : k.activeBoons).map((x) => ({ id, x: x.z ?? x }))
    case 'restriction.if-source-x':
    case 'restriction.if-recipient-x':
      return [...k.banes, ...k.activeBoons].map((x) => ({ id, x: x.z ?? x }))
    case 'trigger.on-remove-x':
    case 'effect.remove-specific':
      return [...named.map((t) => ({ id, x: { id: t.id } })), ...known.map((x) => ({ id, x: x.z ?? x }))]
    case 'bane.z-bane':
    case 'boon.z-boon': {
      const matching = (id === 'bane.z-bane' ? k.banes : k.boons).map((b) => b.z)
      const used = k.others.flatMap((q) => q.bindings.map(reference))
      return matching.flatMap((z) => (z && used.includes(z) ? [{ id, z }] : []))
    }
    case 'bane.cumulative-x':
    case 'bane.delayed-n-x':
    case 'boon.cumulative-x':
    case 'boon.delayed-n-x': {
      const pool = named.filter(
        (b) => b.category === t.category && (!b.functions || b.functions.includes('Action'))
      )
      const entries: Binding[] = [
        ...pool.map((b) => ({ id: b.id })),
        ...(t.category === 'Bane' ? k.banes : k.boons),
      ]
      return entries.map((x) => (id.includes('delayed') ? { id, x, n: 1 } : { id, x }))
    }
    case 'trigger.on-x':
      return [
        ...xs(id, damage),
        ...rolled.map((t) => ({ id, x: { id: t.id } })),
        ...known
          .filter((x) => !lookup(x.id).functions || lookup(x.id).functions!.includes('Action'))
          .map((x) => ({ id, x: x.z ?? x })),
      ]
    default: {
      // Include named conditions in addition to the fixed reference library.
      const values = domains(id, {
        customBanes: k.banes.map(conditionName),
        customBoons: k.boons.map(conditionName),
      })
      return xs(
        id,
        values.filter(
          (x) =>
            ![
              'Control',
              'Amplify Environmental Boon',
              'Reduce Environmental Bane',
              'Boost Initiative',
            ].includes(x)
        )
      ).map((b) => {
        const x = known.find((v) => conditionName(v) === b.x)
        return x ? { id, x } : b
      })
    }
  }
}
