// SRD Effect Tags, Banes & Boons and Environmental Effects.
// Resolve each target/effect against its own modifiers. Declarations have
// already chosen Damage, targets, removal selections and applicable Tags.
import { adjustment, apply, move, nameOf, reduce, type Condition, type Kind } from './conditions.ts'
import { degrees } from './events.ts'
import type { Recipient } from './declaration.ts'
import { lookup, quote, type Binding } from './library.ts'

export type Effect =
  | { kind: 'Damage'; label: string }
  | { kind: 'Bane' | 'Boon'; condition: Condition; cumulative?: boolean }
  | { kind: 'Recover' }
  | { kind: 'Remove'; selected: { kind: Kind; name: string } }
  | { kind: 'Move'; destination: number }
  | { kind: 'Defend' | 'Oppose' | 'Support' }
export type Resolution = {
  initial: number
  critical: boolean
  opposition: number[]
  support: number[]
  own: boolean
  tags: string[]
}
export function outcome(target: Condition[], r: Resolution, e: Effect) {
  const kind =
    e.kind === 'Move' || e.kind === 'Defend' || e.kind === 'Oppose' || e.kind === 'Support'
      ? 'Other'
      : e.kind
  const label = e.kind === 'Damage' ? e.label : 'condition' in e ? nameOf(e.condition) : e.kind
  const delta = adjustment(
    target,
    kind,
    label,
    r.own,
    r.tags.includes('Unreducable'),
    'selected' in e ? e.selected : undefined
  )
  return degrees(
    r.initial,
    r.critical,
    r.opposition,
    delta + r.support.reduce((v, n) => v + Math.max(0, n), 0),
    r.tags
  )
}
export function resolveEffect(
  target: Recipient,
  e: Effect,
  r: Resolution,
  snapshot: Condition[] = target.conditions
) {
  const { success, final } = outcome(snapshot, r, e)
  if (!success) return { success, final }
  switch (e.kind) {
    case 'Damage':
      target.damage = Math.min(target.threshold, target.damage + final)
      if (target.damage >= target.threshold) target.defeated = true
      break
    case 'Recover':
      target.damage = Math.max(0, target.damage - final)
      if (target.damage < target.threshold && (target.damage === 0 || r.tags.includes('Resuscitate')))
        target.defeated = false
      break
    case 'Move': {
      const distance = e.destination - target.zone
      if (
        !Number.isInteger(e.destination) ||
        e.destination < 1 ||
        e.destination > 5 ||
        Math.abs(distance) > Math.ceil(final / 25)
      )
        throw Error('Invalid movement')
      target.zone += move(target.conditions, distance)
      break
    }
    case 'Bane':
    case 'Boon':
      if (e.condition.kind !== e.kind) throw Error('Wrong condition kind')
      return {
        success,
        final,
        pulses: apply(
          target.conditions,
          { ...e.condition, magnitude: Math.ceil(final / 5) },
          e.cumulative
        ),
      }
    case 'Remove':
      reduce(target.conditions, e.selected.kind, e.selected.name, Math.ceil(final / 5))
      break
  }
  return { success, final }
}
export function conditionFromTag(
  b: Binding,
  source: string
): { condition: Condition; delay: number; cumulative: boolean } {
  quote(b)
  const t = lookup(b.id)
  if (t.category !== 'Bane' && t.category !== 'Boon') throw Error('Requires Bane or Boon')
  const kind: Kind = t.category
  if (t.label === 'Delayed N X' || t.label === 'Cumulative X') {
    if (!b.x || typeof b.x === 'string') throw Error('Unbound Tag')
    const nested = conditionFromTag(b.x, source)
    return {
      ...nested,
      delay: b.n ?? nested.delay,
      cumulative: nested.cumulative || t.label === 'Cumulative X',
    }
  }
  const label =
    t.label === 'Control'
      ? 'Controlled by X'
      : t.label === 'Compel'
        ? 'Compel X'
        : t.label.startsWith('Z ')
          ? 'Z'
          : t.label
  const x =
    t.label === 'Control'
      ? source
      : t.label === 'Compel' || t.label === 'Compel X'
        ? 'Spend 1 AP'
        : (b.z ?? b.x)
  if ((/\b[ZX]\b/.test(label) && (typeof x !== 'string' || !x.trim())) || typeof x === 'object')
    throw Error('Specify X')
  return { condition: { kind, label, x, magnitude: 0 }, delay: 0, cumulative: false }
}
export type Environment = { zones: number[]; effects: Condition[]; interactable: boolean }
export function occupy(all: Condition[], zone: number, environments: Environment[]) {
  const local = all.filter((c) => !c.environment)
  for (const env of environments)
    if (env.zones.includes(zone)) {
      for (const c of env.effects) {
        if (c.label.includes('Environmental')) throw Error('Invalid Environmental Bane or Boon')
        if (c.magnitude > 0) apply(local, { ...c, environment: true })
      }
    }
  return local
}
export function interact(env: Environment, zone: number, selected: Condition, final: number) {
  if (!env.interactable || !env.zones.includes(zone) || !env.effects.includes(selected))
    throw Error('Invalid Environmental target')
  selected.magnitude = Math.max(0, selected.magnitude - Math.ceil(Math.max(0, final) / 5))
  env.effects = env.effects.filter((c) => c.magnitude > 0)
}
