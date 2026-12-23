// Delayed Skills, Passive activation, Independent Skills and Skill trackers.
// Keep the rolled result with the pending declaration. Nothing here rolls again.
import type { Binding } from './library.ts'
import { lookup } from './library.ts'
import type { Recipient, Uses } from './declaration.ts'
import type { Condition } from './conditions.ts'
import { triggers, type Event } from './events.ts'

type Window = {
  type: 'turnStart' | 'turnEnd' | 'roundStart' | 'roundEnd'
  owner?: string
  number: number
}
type Trigger = { type: 'event'; label: string; x?: string }
type Due = Window | Trigger | { type: 'indefinite' }
export type Delayed<T> = { owner: string; due: Due; rolled: T; targets?: string[] }
export function delay<T>(owner: string, rolled: T, due: Due, targets?: string[]): Delayed<T> {
  // A Deployment Skill can resolve at the end of deployment, before Round 1.
  if (
    'number' in due &&
    (!Number.isSafeInteger(due.number) || due.number < (due.type === 'roundEnd' ? 0 : 1))
  )
    throw Error('Invalid resolution time')
  return structuredClone({ owner, rolled, due, targets })
}
export function due<T>(
  item: Delayed<T>,
  at: Window | { type: 'event'; event: Event } | { type: 'release'; owner: string }
) {
  const when = item.due
  if (at.type === 'release') return when.type === 'indefinite' && at.owner === item.owner
  if (at.type === 'event') return when.type === 'event' && triggers(when.label, at.event, when.x)
  return when.type === at.type && when.number === at.number && when.owner === at.owner
}
export function beginningOfTurn(uses: Uses) {
  uses.free = 0
}
export function endOfScene(uses: Uses) {
  uses.count = 0
  uses.free = 0
  delete uses.round
}
export function activated(
  binding: Binding[],
  boons: Condition[],
  enable: boolean,
  atDeployment: boolean
) {
  if (
    !binding.some((b) => b.id === 'unique.activated') ||
    boons.some((c) => c.static === undefined || c.kind !== 'Boon')
  )
    throw Error('Expected an Activated Passive')
  const wrapper = binding.find((b) => b.id === 'restriction.x-activation')
  if (atDeployment && enable && wrapper) throw Error('Inactivated at deployment')
  const restriction = enable ? wrapper?.x : undefined
  if (restriction && typeof restriction === 'string') throw Error('Expected a bound Restriction')
  return {
    restriction,
    commit: () => {
      for (const c of boons) c.inactive = !enable
    },
  }
}
export function availableTo(labels: string[], independent: boolean) {
  return independent
    ? labels.includes('Shared') || labels.includes('Shared Only')
    : !labels.includes('Shared Only')
}
export function independentPlacement(
  labels: string[],
  ownerZone: number,
  zone: number,
  deployingWithOwner: boolean
) {
  if (
    !Number.isInteger(zone) ||
    zone < 1 ||
    zone > 5 ||
    (!labels.includes('Detached') && ownerZone !== zone)
  )
    throw Error('Invalid Combat Zone')
  if (deployingWithOwner && labels.includes('X Summon')) throw Error('Starts removed')
  return zone
}
export function restoration(labels: string[], actor: Recipient, when: 'deployment' | 'sceneEnd') {
  if (when === 'deployment' ? labels.includes('Revive') : labels.includes('Reset')) {
    actor.damage = 0
    actor.defeated = false
  }
}
// Adapted from Companion skill-trackers.ts splitAPRange, including the endpoints
// for paying entirely from either legal pool.
export function payers(cost: number, own: number, parent: number, selfDirected: boolean) {
  if (![cost, own, parent].every((n) => Number.isSafeInteger(n) && n >= 0))
    throw Error('Invalid Action Points')
  const min = Math.max(0, cost - (selfDirected ? 0 : parent))
  const max = Math.min(own, cost)
  return Array.from({ length: Math.max(0, max - min + 1) }, (_, i) => ({
    own: max - i,
    parent: cost - max + i,
  }))
}
export function deploymentUse(bindings: Binding[], targets: Recipient[], source: string, used: boolean) {
  return (
    !used &&
    bindings.some((b) => lookup(b.id).label === 'Deployment') &&
    targets.every((t) => t.id === source || t.allied)
  )
}
