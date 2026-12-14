import { emblem, type Icon } from './art.ts'
import type { Skill, Passive, Tag } from './skills.ts'

const icons = new Map<Icon, string>()
export function Pixel({ id }: { id: Icon }) {
  if (!icons.has(id)) icons.set(id, emblem(id).toDataURL())
  return <img data-icon={id} src={icons.get(id)} width={16} height={16} alt="" draggable={false} />
}

const roles: Partial<Record<Tag, Icon>> = {
  Defend: 'shield',
  Move: 'boot',
  Oppose: 'Oppose',
  Recover: 'Recover',
  'Remove Bane': 'Remove Bane',
  'Remove Hinder Attack': 'Remove Bane',
  Fortune: 'Fortune',
  'Fortune Attack': 'Fortune',
  'Fortune Defend': 'Fortune',
  Regenerate: 'Regenerate',
  Hidden: 'Hidden',
  'Reduce Bane': 'Reduce Bane',
  'Boost Attack': 'Boost Attack',
  'Boost Defend': 'Boost Defend',
  'Boost Stamina': 'Boost Stamina',
  'Boost Initiative': 'Boost Initiative',
  'Boost Health': 'Boost Health',
  'Amplify Recover': 'Recover',
}
export function Sigil({ skill }: { skill: Skill | Passive }) {
  const id =
    ('damage' in skill && skill.damage) || skill.list.map((t) => roles[t]).find(Boolean) || 'Boost'
  return <Pixel id={id} />
}
