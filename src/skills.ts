import { tags } from './catalog.ts'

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
export function build(name: string, bp: number, list: readonly Tag[]) {
  if (
    !Number.isSafeInteger(bp) ||
    list.some((t) => !Object.hasOwn(tags, t)) ||
    new Set(list).size !== list.length
  )
    throw Error('Invalid Skill')
  const total = bp - list.reduce((sum, t) => sum + tags[t].cost, 0)
  const range = ranges.filter((r) => list.includes(r)).map(Number)
  const damage = damages.filter((t) => list.includes(t))
  const lucky = list.includes('Lucky')
  const count = list.length - Number(lucky)
  const reaction = defense.every((t) => list.includes(t)) && count === defense.length
  const attack =
    list.includes('Action') &&
    list.includes('Attack') &&
    damage.length === 1 &&
    range.length > 0 &&
    count === range.length + 3
  if (total < 1 || !(attack || reaction)) throw Error('Unsupported combination or insufficient BP')
  return { name, total, bp, list, range, damage: damage[0], reaction, lucky }
}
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
  const magnitude = (points - tags.Flaw.cost - tag.cost) / 5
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
