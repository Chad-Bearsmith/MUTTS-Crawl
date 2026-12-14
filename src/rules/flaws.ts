import { labelOf } from './bindings.ts'
import { lookup, quote, type Binding } from './library.ts'
import { active, nameOf } from './conditions.ts'
import { blockedByDamage, type Recipient } from './declaration.ts'

// SRD 33 Flaw Tags. One notification per matching event, including zero-degree successes.
export type Notice = {
  type: 'receive' | 'use' | 'resolve' | 'summon'
  labels: string[]
  kind?: 'Bane' | 'Boon' | 'Damage'
  success?: boolean
}
export function increase(tags: Binding[], event: Notice) {
  let n = 0
  for (const b of tags) {
    const label = lookup(b.id).label
    if (!label.startsWith('N ')) continue
    if (label.includes(' X') && !event.labels.includes(String(b.x))) continue
    if (label.startsWith('N On ')) {
      if (
        event.type !== 'receive' ||
        !event.success ||
        (label !== 'N On X' && label !== 'N On ' + event.kind)
      )
        continue
    } else if (label.startsWith('N When Summon')) {
      if (event.type !== 'summon') continue
    } else if (label === 'N When X') {
      if (event.type !== 'use') continue
    } else if (event.type !== 'resolve' || event.success !== label.endsWith('Success')) continue
    n += b.n!
  }
  return n
}
export function flawActive(tags: Binding[], actor: Recipient, independent: boolean) {
  const all = active(actor.conditions)
  const has = (label: string) => tags.some((t) => lookup(t.id).label === label)
  if (independent ? !has('Inherited') && !has('Inherited Only') : has('Inherited Only')) return false
  return tags.every((b) => {
    const label = lookup(b.id).label
    if (label === 'If X' || label === 'If Not X')
      return all.some((c) => nameOf(c) === b.x) === (label === 'If X')
    return !blockedByDamage(label, actor.damage, actor.threshold, actor.defeated, b.n)
  })
}
// R22 and R26. A Permanent source whose number only sets duration or
// priority must use its printed cost as Magnitude. Blind is numerical.
export function requiredPermanentMagnitude(bane: Binding): number | undefined {
  const label = lookup(bane.id).label
  if (label === 'Cumulative X' && typeof bane.x === 'object') {
    return requiredPermanentMagnitude(bane.x) === undefined ? undefined : quote(bane)
  }
  return [
    'Compel',
    'Compel X',
    'Control',
    'Disable X',
    'Inactivate X',
    'Misfortune',
    'Misfortune X',
    'Z Bane',
  ].includes(label)
    ? quote(bane)
    : undefined
}
export function flawMagnitude(points: number, bane: Binding, tags: Binding[]) {
  const t = lookup(bane.id)
  if (
    !Number.isSafeInteger(points) ||
    points < 0 ||
    !t.contexts.includes('Flaw') ||
    t.category !== 'Bane' ||
    tags.some((b) => lookup(b.id).category !== 'Flaw')
  )
    throw Error('Invalid Flaw')
  // Flaw Tags, R18 and R28. Changing N does not create a second copy.
  const seen = new Set<string>()
  const has = (id: string) => tags.some((t) => t.id === 'flaw.' + id)
  const over = tags.find((t) => t.id === 'flaw.over-n-10-wounded')?.n
  const under = tags.find((t) => t.id === 'flaw.under-n-10-wounded')?.n
  for (const tag of tags) {
    const key = JSON.stringify([tag.id, tag.x])
    if (seen.has(key)) throw Error('Repeated Flaw Tag')
    seen.add(key)
    if (
      tag.id === 'flaw.if-x' &&
      tags.some((other) => other.id === 'flaw.if-not-x' && other.x === tag.x)
    )
      throw Error('Contradictory condition')
  }
  if (
    (has('if-defeated') &&
      (has('if-not-defeated') || has('if-wounded') || has('if-not-wounded') || over === 10)) ||
    (has('if-not-wounded') && (has('if-wounded') || has('if-not-defeated') || over || under)) ||
    (has('if-wounded') && over) ||
    (has('if-not-defeated') && over === 10) ||
    (under && over && over > under) ||
    (under && t.label === 'Hinder X' && bane.x === 'Health') ||
    (has('inherited') && has('inherited-only'))
  )
    throw Error('Incompatible Flaw Tags')
  const base = quote(bane)
  const magnitude = Math.floor((points - base - tags.reduce((n, b) => n + quote(b), 0)) / 5)
  if (
    magnitude < 0 ||
    (magnitude < 5 && !tags.some((b) => b.n! >= 5 && lookup(b.id).label.startsWith('N ')))
  )
    throw Error('Invalid Static Magnitude')
  if (tags.some((b) => b.id === 'flaw.permanent')) {
    if (['Amplify Fatigue', 'Hinder Initiative'].includes(t.label))
      throw Error('Incompatible with Permanent')
    const required = requiredPermanentMagnitude(bane)
    if (required !== undefined && magnitude !== required)
      throw Error('Permanent Magnitude must equal Bane cost')
  }
  return magnitude
}

// Flaw Rules and Independent Skills. The owner of an Independent's own
// purchase is the Independent. Inherited copies use a separate scope.
export type Flaw = { name: string; points: number; tags: Binding[]; bane: Binding; magnitude: number }
export function makeFlaw(
  name: string,
  points: number,
  bane: Binding,
  tags: Binding[],
  scope: 'owner' | 'independent' = 'owner'
): Flaw {
  if (scope === 'independent' && tags.some((t) => t.id.startsWith('flaw.inherited')))
    throw Error('Independent Skills cannot buy inherited Flaws')
  const magnitude = flawMagnitude(points, bane, tags)
  return { name, points, tags, bane, magnitude }
}
export function boundLabel(b: Binding): string {
  return labelOf(b)
}
export function flawNotices(flaws: Flaw[], actor: Recipient, events: Notice[], inherited = false) {
  const changes: { flaw: Flaw; before: number; after: number; applied: boolean }[] = []
  // Test activation against a common snapshot, then commit each source independently.
  const enabled = flaws.map((f) => flawActive(f.tags, actor, inherited))
  for (const c of actor.conditions) {
    if (c.flawIndex === undefined) continue
    const flaw = flaws[c.flawIndex]
    if (!flaw) throw Error('Unbound Flaw')
    const before = c.magnitude,
      wasInactive = !!c.inactive
    if (!wasInactive) for (const e of events) c.magnitude += increase(flaw.tags, e)
    c.inactive = !enabled[c.flawIndex]
    if (wasInactive !== c.inactive || before !== c.magnitude)
      changes.push({ flaw, before, after: c.magnitude, applied: wasInactive && !c.inactive })
  }
  return changes
}
