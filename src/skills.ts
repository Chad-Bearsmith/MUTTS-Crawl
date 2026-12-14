import { checkStructure, priceTags } from './rules/library.ts'
import { flawMagnitude } from './rules/flaws.ts'
import { chargeTags, tags } from './catalog.ts'

export type Tag = keyof typeof tags
export const damages = [
  'Fire',
  'Bludgeoning',
  'Cold',
  'Electric',
  'Radiant',
  'Void',
  'Acid',
  'Slashing',
  'Piercing',
  'Psychic',
] as const
export type Damage = (typeof damages)[number]
export const ranges = ['0', '1', '2', '3', '4'] as const
export const defense: Tag[] = ['Reaction', 'On Attack', 'Defend', 'Reactive', 'Self Only']
export const banes: Tag[] = [
  'Hinder Attack',
  'Hinder',
  'Blind',
  'Immobile',
  'Misfortune',
  'Amplify Bane',
  'Reduce Boon',
  'Reduce Recover',
]
export const boons: Tag[] = [
  'Boost Attack',
  'Boost Defend',
  'Boost',
  'Fortune',
  'Hidden',
  'Reduce Bane',
  'Amplify Boon',
  'Amplify Recover',
]
export const unique: Tag[] = [
  'Lucky',
  'Unerring',
  'Unreducable',
  'Undefendable',
  'Unreactable',
  'Unopposable',
]
export const usageLimits: Tag[] = [
  'Cooldown 1',
  'Cooldown 2',
  'If Wounded',
  'If Target Wounded',
  ...chargeTags,
]
export const restrictions: Tag[] = [
  ...usageLimits,
  'If Not Wounded',
  'If Target Not Wounded',
  'Weak',
  'Minimal',
  'Unlucky',
]
function binding(t: Tag) {
  const id = tags[t].id
  if (id === 'restriction.charges') return { id, n: parseInt(t) }
  if (t === 'Hinder Attack' || t === 'Boost Attack' || t === 'Boost Defend')
    return { id, x: t.split(' ')[1] }
  if (t === 'Remove Hinder Attack') return { id, x: 'Hinder Attack' }
  return { id }
}
export function build(name: string, bp: number, list: readonly Tag[]) {
  if (
    !Number.isSafeInteger(bp) ||
    bp < 1 ||
    list.some((t) => !Object.hasOwn(tags, t)) ||
    new Set(list).size !== list.length
  )
    throw Error('Invalid Skill')
  const bindings = list.map(binding)
  checkStructure(bindings)
  const cost = priceTags(bindings)
  const total = bp - cost
  const has = (t: Tag) => list.includes(t)
  const distances = ranges.filter(has)
  const range = has('Any') ? ranges.map(Number) : distances.map(Number)
  const damage = damages.filter(has)
  const lucky = has('Lucky')
  const limits = restrictions.filter(has)
  const bane = banes.filter(has)
  const boon = boons.filter(has)
  const specials = unique.filter(has)
  const defend = has('Defend')
  const oppose = has('Oppose')
  let ordered: Tag[]
  if (defend)
    ordered = [
      'Reaction',
      'On Attack',
      'Defend',
      ...(lucky ? ['Lucky' as const] : []),
      'Reactive',
      'Self Only',
    ]
  else if (oppose && distances.length && !has('0'))
    ordered = ['Reaction', 'On Defend', 'Oppose', ...distances]
  else if (has('Bolster') && boon.length === 1) ordered = ['Action', 'Bolster', ...boon, 'Self']
  else if (has('Recover') || has('Remove Hinder Attack'))
    ordered = ['Action', has('Recover') ? 'Recover' : 'Remove Hinder Attack', 'Self']
  else if (
    has('Attack') &&
    bane.length <= 1 &&
    damage.length === 1 &&
    range.length &&
    limits.length <= 1 &&
    !(lucky && has('Unlucky'))
  ) {
    ordered = [
      'Action',
      'Attack',
      damage[0],
      ...bane,
      ...specials,
      ...limits,
      ...(has('Any') ? ['Any' as const] : distances),
    ]
  } else throw Error('Unsupported combination')
  if (cost < 0 || total < 1 || ordered.length !== list.length || !ordered.every(has))
    throw Error('Unsupported combination or insufficient BP')
  return { name, total, bp, list: ordered, range, damage: damage[0], reaction: defend || oppose, lucky }
}
export function passive(name: string, bp: number, boon: Tag = 'Boost Defend') {
  if (!boons.includes(boon)) throw Error('Invalid Passive Boon')
  const list: Tag[] = ['Passive', boon]
  checkStructure(list.map(binding))
  const magnitude = Math.floor((bp - priceTags(list.map(binding))) / 5)
  if (!Number.isSafeInteger(bp) || magnitude < 1) throw Error('Invalid Static Magnitude')
  return { name, bp, list, magnitude }
}
export type Passive = ReturnType<typeof passive>
export type Skill = ReturnType<typeof build>
export const skills = {
  strike: build('Strike', 100, ['Action', 'Attack', 'Bludgeoning', '0']),
  fire: build('Fire Bolt', 100, ['Action', 'Attack', 'Fire', '0', '1', '2']),
  defend: build('Defend', 100, defense),
}
// SRD Creating Flaws. Fixed 55 FP budget, one supported Bane, no extra Flaw Tags.
function hinder(name: string, binding: 'Initiative' | keyof typeof skills, targetName?: string) {
  const initiative = binding === 'Initiative'
  const points = 55
  const tag = initiative ? tags['Hinder Initiative'] : tags['Hinder X']
  const magnitude = flawMagnitude(points, { id: tag.id, x: binding }, [])
  if (!Number.isInteger(magnitude) || magnitude < 5) throw Error('Invalid Flaw Magnitude')
  const target = initiative ? 'Initiative' : (targetName ?? skills[binding].name)
  const rolls = initiative ? 'Stamina rolls for Initiative' : target + ' rolls'
  return { name, points, magnitude, bane: 'Hinder ' + target, description: `−${magnitude} to ${rolls}.` }
}
export function duelFlaws(attacks?: Skill[]) {
  return [
    hinder('Slow to Act', 'Initiative'),
    hinder('Sodden Wick', 'fire', attacks?.[1].name),
    hinder('Shaky Grip', 'strike', attacks?.[0].name),
    hinder('Rattled', 'defend'),
  ]
}
export const flaws = duelFlaws()
export const names = ['Rowan', 'Lantern Frog'] as const

// SRD Skill Stunting. These are the temporary bindings with execution support
// in Bellwater. The purchased Skill and its BP never change.
export const stunts = [
  'Any',
  'Lucky',
  'Unerring',
  'Unreducable',
  'Undefendable',
  'Hinder Attack',
  'Blind',
  'Immobile',
] as const
export type Stunt = (typeof stunts)[number]
export function canStunt(k: Skill, t: Stunt) {
  return (
    k.list.includes('Attack') &&
    !k.list.includes(t) &&
    stunts.includes(t) &&
    !(banes.includes(t) && k.list.some((b) => banes.includes(b)))
  )
}
export function stunted(k: Skill, t: Stunt): Skill {
  if (!canStunt(k, t)) throw Error('Unsupported Skill Stunt')
  const ordered = [...k.list, t].sort((a, b) => order(a) - order(b))
  const penalty = priceTags([binding(t)], true)
  return {
    ...k,
    total: k.total - penalty,
    list: ordered,
    lucky: k.lucky || t === 'Lucky',
    range: t === 'Any' ? ranges.map(Number) : k.range,
  }
}
function order(t: Tag) {
  return [
    'function',
    'trigger',
    'opposition',
    'effect',
    'damage',
    'bane',
    'boon',
    'unique',
    'restriction',
    'range',
  ].indexOf(tags[t].id.split('.')[0])
}
