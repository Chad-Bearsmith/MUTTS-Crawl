import { lookup, quote, type Binding } from './library.ts'
import { active, nameOf } from './conditions.ts'
import { blockedByDamage, type Recipient } from './declaration.ts'

// SRD 33 Flaw Tags. One notification per matching event, including zero-degree successes.
type Notice = {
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
    if (
      ['Compel', 'Compel X', 'Misfortune', 'Misfortune X', 'Fortune', 'Fortune X'].includes(t.label) &&
      magnitude !== base
    )
      throw Error('Permanent Magnitude must equal Bane cost')
  }
  return magnitude
}
